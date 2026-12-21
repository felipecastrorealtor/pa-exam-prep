#!/usr/bin/env python3
"""
REPA Exam - gera o QUIZ EM AUDIO de uma unidade (Rosa pergunta, Leo responde).

Para cada pergunta sai UM mp3:
    Rosa le a pergunta e as 4 opcoes  ->  5 s de silencio  ->  Leo da a resposta e a explicacao

Uso (no Terminal do Mac, na pasta onde estao este arquivo e o u12_foco.json):

  python3 gerar_audio_quiz.py u12_foco.json --dry-run       # so mostra o plano e o custo, nao gasta nada
  export ELEVENLABS_API_KEY="sua_chave"                     # ou um arquivo clave.txt ao lado deste script
  python3 gerar_audio_quiz.py u12_foco.json --max 2         # teste barato: so as 2 primeiras perguntas
  python3 gerar_audio_quiz.py u12_foco.json                 # tudo, ingles e espanhol
  python3 gerar_audio_quiz.py u12_foco.json --subir "/caminho/pa-exam-prep/.env.local"   # envia ao Supabase

Saida (pasta saida_quiz/):
  u12/quiz/manifest_en.json, manifest_es.json   o que o app le
  u12/quiz/en/<id>.mp3, u12/quiz/es/<id>.mp3    um audio por pergunta
  pedacos/                                      cada fala gerada. Rodar de novo NAO paga de novo
                                                o que ja existe; se o texto de uma pergunta mudar,
                                                so aquela e gerada outra vez.

So usa a biblioteca padrao do Python. Com ffmpeg instalado a montagem fica mais limpa;
sem ffmpeg os mp3 sao colados direto (funciona nos players comuns).
"""

import argparse
import base64
import gzip
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

API_URL = "https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128"

# As mesmas vozes das licoes, aprovadas pelo Felipe em 2026-12-08
VOZES = {
    "en": {"ROSA": "hpp4J3VqNfWAUOO0d1Us",   # Bella
           "LEO": "bIHbv24MWmeRgasZH58o"},   # Will
    "es": {"ROSA": "UcpB3f4Ne4RRTJYYSYto",   # Veronica
           "LEO": "z6vu4JkXfzngnDkZNXOu"},   # Rodriguez - Calm
}

PAUSA_PENSAR = 5   # segundos de silencio entre a pergunta e a resposta
PAUSA_FINAL = 1    # respiro antes da pergunta seguinte
LETRAS = ["A", "B", "C", "D"]
PEDIDOS = {"feitos": 0}   # pedidos pagos feitos nesta rodada
BUCKET = "lesson-content"

# 1 segundo de silencio em mp3 (44,1 kHz, 128 kbps), para colar sem ffmpeg.
SILENCIO = {
    "mono": "H4sIAGJUKWsC/+3TsQ2CYACE0SMwiBMYjDaUFHZSso+JCxBmcBCLfysKtIXaWJj3jXAvty5TSf1K9UxySC73pLn1w/V8PLXtqG2/X2Zd5tLtgUAQIkSIECFChAgRIkSIkAgRIkSIECFChAgRIkRIhAgRIkSIECFChAgR+i+gj9BUugchFyJEiJAIESJEiBAhQoQIESJEiBAhQoQI6Uu9AXXjV89OQQAA",
    "stereo": "H4sIAGJUKWsC/+3TsQnCUBSG0V+wsJGs4AQS0QFMYadlNniNW7iBwRkc0D5FfBNYCYI5H7d4t7wc3jQOJc0ruSZZJetNsqjzrGt9Hm7J8txdTvvtrm37+fXz26fxUY73z0D9nCNEiBAhQoQIESJEiBAhQoQIESJEiBAhQoQIESJEiBAhQoQIESJEiBAhQv8AVIWG0jWEfCFChAgRIkSIECFChAgRIkSIECFChAgRIqQv9QbjaXMkTkEAAA==",
}


def impressao_digital(q, lang):
    """Mesmo calculo de audioQuizHash em lib/audio-quiz/storage.ts. Se o texto da
    pergunta mudar no banco, o app deixa de tocar este audio ate ser regravado."""
    t = q[lang]
    campos = [t["question"], *t["options"], q["correct"], t["explanation"]]
    return hashlib.sha256("\x1f".join(campos).encode("utf-8")).hexdigest()


def fim(texto):
    """Garante um ponto final, sem duplicar o que ja existe."""
    texto = " ".join(texto.split())
    return texto if texto[-1:] in ".?!:" else texto + "."


def falas(q, lang):
    """(texto da Rosa, texto do Leo) de uma pergunta."""
    t = q[lang]
    opcoes = " ".join(f"{letra}: {fim(op)}" for letra, op in zip(LETRAS, t["options"]))
    pergunta = f"{fim(t['question'])} [short pause] {opcoes}"
    certa = t["options"][LETRAS.index(q["correct"])]
    abre = "La respuesta es la" if lang == "es" else "The answer is"
    resposta = f"{abre} {q['correct']}: {fim(certa)}"
    if t["explanation"].strip():
        resposta += " " + fim(t["explanation"])
    return pergunta, resposta


def chamar_api(chave, voz, texto, modelo):
    corpo = {"model_id": modelo, "inputs": [{"text": texto, "voice_id": voz}]}
    pedido = urllib.request.Request(
        API_URL,
        data=json.dumps(corpo).encode("utf-8"),
        headers={"xi-api-key": chave, "Content-Type": "application/json"},
        method="POST",
    )
    for tentativa in range(1, 4):
        try:
            with urllib.request.urlopen(pedido, timeout=300) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            erro = e.read().decode("utf-8", "replace")
            if e.code in (429, 500, 502, 503) and tentativa < 3:
                print(f"      erro {e.code}, tentando de novo em {10 * tentativa}s...")
                time.sleep(10 * tentativa)
                continue
            sys.exit(f"Erro {e.code} da API: {erro}\nO que ja foi gerado esta salvo; rode de novo para continuar.")
        except urllib.error.URLError as e:
            if tentativa < 3:
                time.sleep(10 * tentativa)
                continue
            sys.exit(f"Sem conexao com a API: {e}")


def duracao_da_resposta(resposta):
    segs = resposta.get("voice_segments") or []
    if segs:
        return max(s["end_time_seconds"] for s in segs)
    fins = (resposta.get("alignment") or {}).get("character_end_times_seconds") or []
    return fins[-1] if fins else 0.0


def canais(mp3):
    """'mono' ou 'stereo', lido do primeiro quadro do mp3. None se nao for 44,1 kHz / 128 kbps."""
    with open(mp3, "rb") as f:
        b = f.read(65536)
    if b[:3] == b"ID3" and len(b) > 10:   # pula a etiqueta ID3, se houver
        tam = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]
        b = b[10 + tam:]
    for i in range(len(b) - 3):
        if b[i] == 0xFF and (b[i + 1] & 0xFE) == 0xFA:        # MPEG-1 Layer III
            if (b[i + 2] >> 4) != 9 or ((b[i + 2] >> 2) & 3) != 0:
                return None                                    # nao e 128 kbps / 44,1 kHz
            return "mono" if (b[i + 3] >> 6) == 3 else "stereo"
    return None


def simular(caminho, lang, papel, texto):
    """--simular: um tom no lugar da voz, para testar a montagem sem gastar creditos."""
    dur = max(1.5, len(texto) / 15.0)
    freq = {"ROSA": 520, "LEO": 260}[papel] + (40 if lang == "es" else 0)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-t", f"{dur:.2f}",
                    "-i", f"sine=frequency={freq}:sample_rate=44100", "-ac", "1", "-c:a", "libmp3lame",
                    "-b:a", "128k", "-write_xing", "0", "-id3v2_version", "0", caminho], check=True)
    return dur


def montar(p_mp3, r_mp3, destino):
    """pergunta + silencio + resposta + respiro, num so mp3."""
    if shutil.which("ffmpeg"):
        mono = "aresample=44100,aformat=channel_layouts=mono"
        filtro = (f"[0:a]{mono}[p];[1:a]{mono}[r];"
                  f"anullsrc=r=44100:cl=mono,atrim=duration={PAUSA_PENSAR}[s1];"
                  f"anullsrc=r=44100:cl=mono,atrim=duration={PAUSA_FINAL}[s2];"
                  "[p][s1][r][s2]concat=n=4:v=0:a=1[out]")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p_mp3, "-i", r_mp3,
                        "-filter_complex", filtro, "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "128k",
                        "-write_xing", "0", "-id3v2_version", "0", destino], check=True)
        return
    tipo = canais(p_mp3)
    if tipo is None or canais(r_mp3) != tipo:
        sys.exit("Os audios vieram num formato que nao da para colar sem ffmpeg.\n"
                 "Instale com:  brew install ffmpeg   e rode de novo (nada sera cobrado outra vez).")
    silencio = gzip.decompress(base64.b64decode(SILENCIO[tipo]))
    with open(destino, "wb") as out:
        out.write(open(p_mp3, "rb").read())
        out.write(silencio * PAUSA_PENSAR)
        out.write(open(r_mp3, "rb").read())
        out.write(silencio * PAUSA_FINAL)


def gerar_idioma(args, dados, lang, chave):
    unidade = dados["unit"]
    perguntas = dados["questions"][: args.max] if args.max else dados["questions"]
    plano = [(q, *falas(q, lang)) for q in perguntas]
    total = sum(len(p) + len(r) for _, p, r in plano)
    print(f"\n[{lang.upper()}] {len(plano)} perguntas, {len(plano) * 2} pedidos, "
          f"{total:,} caracteres (~{total:,} creditos no {args.modelo})")
    if args.dry_run:
        for q, p, r in plano:
            print(f"   pergunta {q['legacy_id']:>3}  Rosa {len(p):4d}  Leo {len(r):4d} caracteres")
        return total

    pedacos = os.path.join(args.saida, "pedacos")
    pasta = os.path.join(args.saida, f"u{unidade}", "quiz")
    os.makedirs(pedacos, exist_ok=True)
    os.makedirs(os.path.join(pasta, lang), exist_ok=True)

    itens = []
    for n, (q, p_txt, r_txt) in enumerate(plano, 1):
        partes = []
        for papel, texto in (("ROSA", p_txt), ("LEO", r_txt)):
            marca = hashlib.sha256(f"{args.modelo}|{VOZES[lang][papel]}|{texto}".encode("utf-8")).hexdigest()[:12]
            base = os.path.join(pedacos, f"{lang}_{q['id']}_{papel.lower()}_{marca}")
            mp3, meta = base + ".mp3", base + ".json"
            if os.path.exists(mp3) and os.path.exists(meta):
                dur = json.load(open(meta))["duracao"]
            elif args.simular:
                dur = simular(mp3, lang, papel, texto)
                json.dump({"duracao": dur, "texto": texto}, open(meta, "w"), ensure_ascii=False)
            else:
                if not chave:
                    sys.exit('Falta a chave: export ELEVENLABS_API_KEY="sua_chave", ou um arquivo clave.txt ao lado deste script.')
                if args.max_pedidos and PEDIDOS["feitos"] >= args.max_pedidos:
                    print(f"\nPAUSA: {PEDIDOS['feitos']} pedidos feitos nesta rodada (--max-pedidos). "
                          "Rode de novo para continuar; nada e cobrado duas vezes.")
                    sys.exit(3)
                PEDIDOS["feitos"] += 1
                print(f"   pergunta {q['legacy_id']:>3} ({n}/{len(plano)}): gerando {papel.title()}...")
                resp = chamar_api(chave, VOZES[lang][papel], texto, args.modelo)
                audio = base64.b64decode(resp["audio_base64"])
                with open(mp3, "wb") as f:
                    f.write(audio)
                dur = duracao_da_resposta(resp) or len(audio) / 16000.0
                json.dump({"duracao": dur, "texto": texto}, open(meta, "w"), ensure_ascii=False)
            partes.append((mp3, dur))

        (p_mp3, p_dur), (r_mp3, r_dur) = partes
        arquivo = f"{lang}/{q['id']}.mp3"
        montar(p_mp3, r_mp3, os.path.join(pasta, arquivo))
        itens.append({
            "id": q["id"],
            "hash": impressao_digital(q, lang),
            "file": arquivo,
            "seconds": round(p_dur + PAUSA_PENSAR + r_dur + PAUSA_FINAL, 2),
            "answer_at": round(p_dur + PAUSA_PENSAR, 2),
        })

    manifesto = {"version": 1, "unit": unidade, "lang": lang, "pause_seconds": PAUSA_PENSAR, "items": itens}
    with open(os.path.join(pasta, f"manifest_{lang}.json"), "w", encoding="utf-8") as f:
        json.dump(manifesto, f, ensure_ascii=False, indent=1)
    minutos = sum(i["seconds"] for i in itens) / 60
    print(f"   pronto: {len(itens)} audios em {pasta}/{lang}/ ({minutos:.1f} min no total)")
    return total


def subir(args, dados, langs):
    """Envia os mp3 e, por ultimo, os manifestos: o app so passa a mostrar o quiz
    quando todos os audios ja estao la."""
    env = {}
    for linha in open(os.path.expanduser(args.subir), encoding="utf-8"):
        if "=" in linha and not linha.lstrip().startswith("#"):
            k, v = linha.strip().split("=", 1)
            env[k] = v.strip().strip('"').strip("'")
    try:
        url, chave = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    except KeyError as e:
        sys.exit(f"Nao achei {e} em {args.subir}")
    raiz = f"u{dados['unit']}/quiz"
    local = os.path.join(args.saida, raiz)
    fila = []
    for lang in langs:
        manifesto = json.load(open(os.path.join(local, f"manifest_{lang}.json"), encoding="utf-8"))
        fila += [(i["file"], "audio/mpeg") for i in manifesto["items"]]
    fila += [(f"manifest_{lang}.json", "application/json") for lang in langs]
    print(f"\nEnviando {len(fila)} arquivos para {BUCKET}/{raiz}/ ...")
    for nome, tipo in fila:
        corpo = open(os.path.join(local, nome), "rb").read()
        pedido = urllib.request.Request(
            f"{url}/storage/v1/object/{BUCKET}/{raiz}/{nome}", data=corpo, method="POST",
            headers={"apikey": chave, "Authorization": "Bearer " + chave, "Content-Type": tipo, "x-upsert": "true"})
        try:
            with urllib.request.urlopen(pedido, timeout=300) as r:
                estado = r.status
        except urllib.error.HTTPError as e:
            sys.exit(f"   {nome}: erro {e.code} {e.read().decode('utf-8', 'replace')[:200]}")
        print(f"   {nome:<52} {len(corpo):>9} bytes -> {estado}")
    print("Enviado. O quiz em audio ja aparece no app para esta unidade.")


def main():
    p = argparse.ArgumentParser(description="Gera o quiz em audio de uma unidade do REPA Exam.")
    p.add_argument("perguntas", help="arquivo .json com as perguntas, ex.: u12_foco.json")
    p.add_argument("--lang", choices=["en", "es", "ambos"], default="ambos")
    p.add_argument("--modelo", default="eleven_v4", help="eleven_v4 (padrao, o mesmo das licoes) ou eleven_v3")
    p.add_argument("--saida", default="saida_quiz")
    p.add_argument("--max", type=int, default=0, help="so as N primeiras perguntas (para testar gastando pouco)")
    p.add_argument("--max-pedidos", type=int, default=0, help="para depois de N pedidos novos; rode de novo para continuar")
    p.add_argument("--dry-run", action="store_true", help="so mostra o plano e o custo")
    p.add_argument("--simular", action="store_true", help="tons no lugar das vozes, sem gastar creditos (precisa de ffmpeg)")
    p.add_argument("--subir", metavar=".env.local", help="depois de gerar, envia ao Supabase usando as chaves deste arquivo")
    args = p.parse_args()

    with open(args.perguntas, encoding="utf-8") as f:
        dados = json.load(f)
    langs = ["en", "es"] if args.lang == "ambos" else [args.lang]
    chave = os.environ.get("ELEVENLABS_API_KEY", "")
    # Mesma convencao do gerador das licoes: a chave tambem pode ficar num
    # arquivo clave.txt ao lado do script.
    arquivo_chave = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clave.txt")
    if not chave and os.path.exists(arquivo_chave):
        with open(arquivo_chave, encoding="utf-8") as f:
            linhas = [linha.strip() for linha in f.read().splitlines() if linha.strip()]
        # Tolera um arquivo com mais coisas coladas: fica com a linha que e a chave.
        chave = next((linha for linha in linhas if linha.startswith("sk_")), linhas[-1] if linhas else "")
    if args.simular and not shutil.which("ffmpeg"):
        sys.exit("--simular precisa do ffmpeg.")

    total = sum(gerar_idioma(args, dados, lang, chave) for lang in langs)
    if args.dry_run:
        print(f"\nTotal: {total:,} caracteres. Nada foi gerado nem cobrado.")
        return
    if args.max:
        print(f"\nAtencao: --max {args.max} gerou so parte da unidade. Nao envie assim: rode sem --max antes de --subir.")
        if args.subir:
            sys.exit("Envio cancelado por causa do --max.")
    if args.subir:
        subir(args, dados, langs)


if __name__ == "__main__":
    main()
