#!/usr/bin/env python3
"""
REPA Exam - gera o QUIZ EM AUDIO de uma unidade (Rosa pergunta, Leo responde).

Para cada pergunta sai UM mp3:
    Rosa le a pergunta e as 4 opcoes  ->  5 s de silencio  ->  Leo da a resposta e a explicacao

Uso (no Terminal do Mac, na pasta onde esta este arquivo):

  # Uma unidade a partir de um arquivo de perguntas ja exportado
  python3 gerar_audio_quiz.py u12_foco.json --dry-run       # so mostra o plano e o custo, nao gasta nada
  python3 gerar_audio_quiz.py u12_foco.json --max 2         # teste barato: so as 2 primeiras perguntas
  python3 gerar_audio_quiz.py u12_foco.json --subir "/caminho/pa-exam-prep/.env.local"

  # Varias unidades em sequencia, lendo as perguntas do modo Foco direto do Supabase,
  # gerando, enviando e parando sozinho quando os creditos nao cobrem a proxima unidade
  python3 gerar_audio_quiz.py --lote 1-11,14-21 --env "/caminho/pa-exam-prep/.env.local"

A chave do ElevenLabs vem de ELEVENLABS_API_KEY ou de um arquivo clave.txt ao lado deste script.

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
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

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
INDICE = "quiz-index.json"   # na raiz do bucket: as unidades que tem quiz em audio
CREDITOS_POR_CARACTERE = 0.46   # medido no piloto da unidade 12: ~0,44
RESERVA = 500                   # creditos que nunca sao gastos


class Parar(Exception):
    """Motivo para interromper sem perder nada do que ja foi gerado."""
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
            raise Parar(f"Erro {e.code} da API: {erro[:300]}")
        except urllib.error.URLError as e:
            if tentativa < 3:
                time.sleep(10 * tentativa)
                continue
            raise Parar(f"Sem conexao com a API: {e}")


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


def saldo(chave):
    """Creditos que restam no ciclo do ElevenLabs."""
    pedido = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": chave})
    with urllib.request.urlopen(pedido, timeout=30) as r:
        d = json.loads(r.read().decode("utf-8"))
    return d["character_limit"] - d["character_count"]


def plano_da_unidade(args, dados, langs):
    """Tudo o que a unidade precisa: [(lang, pergunta, [(papel, texto, mp3, meta), ...]), ...]."""
    perguntas = dados["questions"][: args.max] if args.max else dados["questions"]
    pedacos = os.path.join(args.saida, "pedacos")
    plano = []
    for lang in langs:
        for q in perguntas:
            partes = []
            for papel, texto in zip(("ROSA", "LEO"), falas(q, lang)):
                marca = hashlib.sha256(f"{args.modelo}|{VOZES[lang][papel]}|{texto}".encode("utf-8")).hexdigest()[:12]
                base = os.path.join(pedacos, f"{lang}_{q['id']}_{papel.lower()}_{marca}")
                partes.append((papel, texto, base + ".mp3", base + ".json"))
            plano.append((lang, q, partes))
    return plano


def faltando(plano):
    return [(lang, papel, texto, mp3, meta) for lang, _, partes in plano
            for papel, texto, mp3, meta in partes if not (os.path.exists(mp3) and os.path.exists(meta))]


def gerar_pedaco(args, chave, lang, papel, texto, mp3, meta):
    if args.simular:
        dur = simular(mp3, lang, papel, texto)
    else:
        resp = chamar_api(chave, VOZES[lang][papel], texto, args.modelo)
        audio = base64.b64decode(resp["audio_base64"])
        with open(mp3 + ".tmp", "wb") as f:
            f.write(audio)
        os.replace(mp3 + ".tmp", mp3)
        dur = duracao_da_resposta(resp) or len(audio) / 16000.0
    with open(meta, "w", encoding="utf-8") as f:
        json.dump({"duracao": dur, "texto": texto}, f, ensure_ascii=False)


def gerar_unidade(args, dados, langs, chave, prazo):
    """Gera o que falta, monta os mp3 e escreve os manifestos.
    Devolve True quando a unidade esta completa; False se parou por tempo ou --max-pedidos."""
    unidade = dados["unit"]
    plano = plano_da_unidade(args, dados, langs)
    total = sum(len(t) for _, _, partes in plano for _, t, _, _ in partes)
    falta = faltando(plano)
    chars_falta = sum(len(t) for _, _, t, _, _ in falta)
    print(f"[U{unidade}] {len(plano)} audios ({'+'.join(langs)}), {total:,} caracteres; "
          f"faltam {len(falta)} pedidos, {chars_falta:,} caracteres (~{int(chars_falta * CREDITOS_POR_CARACTERE):,} creditos)")
    if args.dry_run:
        return True

    os.makedirs(os.path.join(args.saida, "pedacos"), exist_ok=True)
    if falta and not args.simular:
        if not chave:
            raise Parar('Falta a chave: export ELEVENLABS_API_KEY="sua_chave", ou um arquivo clave.txt ao lado deste script.')
        resta = saldo(chave)
        precisa = int(chars_falta * CREDITOS_POR_CARACTERE) + RESERVA
        if resta < precisa:
            raise Parar(f"SEM CREDITOS para a unidade {unidade}: restam {resta:,}, precisa de ~{precisa:,}.")

    if args.max_pedidos:
        falta = falta[: max(0, args.max_pedidos - PEDIDOS["feitos"])]
    erros = []

    def trabalho(item):
        if erros or time.time() > prazo:
            return False
        try:
            gerar_pedaco(args, chave, *item)
            return True
        except Parar as e:
            erros.append(str(e))
            return False

    if falta:
        with ThreadPoolExecutor(max_workers=max(1, args.paralelo)) as pool:
            feitos = sum(1 for ok in pool.map(trabalho, falta) if ok)
        PEDIDOS["feitos"] += feitos
        print(f"[U{unidade}] {feitos} pedidos gerados nesta rodada")
    if erros:
        raise Parar(erros[0])
    if faltando(plano):
        return False

    pasta = os.path.join(args.saida, f"u{unidade}", "quiz")
    for lang in langs:
        os.makedirs(os.path.join(pasta, lang), exist_ok=True)
        itens = []
        for l, q, partes in plano:
            if l != lang:
                continue
            (_, _, p_mp3, p_meta), (_, _, r_mp3, r_meta) = partes
            p_dur = json.load(open(p_meta, encoding="utf-8"))["duracao"]
            r_dur = json.load(open(r_meta, encoding="utf-8"))["duracao"]
            arquivo = f"{lang}/{q['id']}.mp3"
            destino = os.path.join(pasta, arquivo)
            # Remonta so quando um pedaco e mais novo que o mp3 final.
            if not os.path.exists(destino) or os.path.getmtime(destino) < max(os.path.getmtime(p_mp3), os.path.getmtime(r_mp3)):
                montar(p_mp3, r_mp3, destino)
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
        print(f"[U{unidade}] {lang}: {len(itens)} audios, {sum(i['seconds'] for i in itens) / 60:.1f} min")
    return True


def ler_env(caminho):
    env = {}
    for linha in open(os.path.expanduser(caminho), encoding="utf-8"):
        if "=" in linha and not linha.lstrip().startswith("#"):
            k, v = linha.strip().split("=", 1)
            env[k] = v.strip().strip('"').strip("'")
    try:
        return env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/"), env["SUPABASE_SERVICE_ROLE_KEY"]
    except KeyError as e:
        sys.exit(f"Nao achei {e} em {caminho}")


def supabase(url, chave, metodo, caminho, corpo=None, tipo="application/json"):
    cab = {"apikey": chave, "Authorization": "Bearer " + chave}
    if corpo is not None:
        cab.update({"Content-Type": tipo, "x-upsert": "true"})
    pedido = urllib.request.Request(url + caminho, data=corpo, method=metodo, headers=cab)
    try:
        with urllib.request.urlopen(pedido, timeout=300) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def perguntas_do_foco(url, chave, unidade):
    """As perguntas ativas do modo Foco da unidade, no formato dos arquivos uNN_foco.json."""
    campos = ("id,legacy_id,correct,question_en,option_a_en,option_b_en,option_c_en,option_d_en,explanation_en,"
              "question_translations(question_es,option_a_es,option_b_es,option_c_es,option_d_es,explanation_es)")
    estado, corpo = supabase(url, chave, "GET",
                             f"/rest/v1/questions?select={urllib.parse.quote(campos, safe='(),_')}"
                             f"&unit_id=eq.{unidade}&enabled=is.true&is_essential=is.true&order=legacy_id")
    if estado != 200:
        raise Parar(f"Supabase respondeu {estado} ao ler a unidade {unidade}: {corpo[:200]!r}")
    perguntas = []
    for q in json.loads(corpo.decode("utf-8")):
        t = q.get("question_translations")
        t = t[0] if isinstance(t, list) and t else t
        if not t or not all(t.get(k) for k in ("question_es", "option_a_es", "option_b_es", "option_c_es", "option_d_es")):
            continue   # sem traducao completa: fica fora (o app tambem nao mostraria em espanhol)
        perguntas.append({
            "id": q["id"], "legacy_id": q["legacy_id"], "correct": q["correct"],
            "en": {"question": q["question_en"],
                   "options": [q["option_a_en"], q["option_b_en"], q["option_c_en"], q["option_d_en"]],
                   "explanation": q.get("explanation_en") or ""},
            "es": {"question": t["question_es"],
                   "options": [t["option_a_es"], t["option_b_es"], t["option_c_es"], t["option_d_es"]],
                   "explanation": t.get("explanation_es") or ""},
        })
    return {"unit": unidade, "set": "foco", "questions": perguntas}


def subir(args, dados, langs, url, chave):
    """Envia os mp3, depois os manifestos e por ultimo o indice: o app so passa a
    mostrar o quiz de uma unidade quando todos os audios dela ja estao la."""
    unidade = dados["unit"]
    raiz = f"u{unidade}/quiz"
    local = os.path.join(args.saida, raiz)
    fila = []
    for lang in langs:
        manifesto = json.load(open(os.path.join(local, f"manifest_{lang}.json"), encoding="utf-8"))
        fila += [(i["file"], "audio/mpeg") for i in manifesto["items"]]
    fila += [(f"manifest_{lang}.json", "application/json") for lang in langs]

    def enviar(item):
        nome, tipo = item
        corpo = open(os.path.join(local, nome), "rb").read()
        estado, resposta = supabase(url, chave, "POST", f"/storage/v1/object/{BUCKET}/{raiz}/{nome}", corpo, tipo)
        return nome, estado, resposta

    mp3s = [f for f in fila if f[1] == "audio/mpeg"]
    with ThreadPoolExecutor(max_workers=4) as pool:
        resultados = list(pool.map(enviar, mp3s))
    resultados += [enviar(f) for f in fila if f[1] != "audio/mpeg"]
    ruins = [(n, e, r[:120]) for n, e, r in resultados if e not in (200, 201)]
    if ruins:
        raise Parar(f"Falha ao enviar a unidade {unidade}: {ruins[:2]}")

    estado, corpo = supabase(url, chave, "GET", f"/storage/v1/object/{BUCKET}/{INDICE}")
    unidades = set(json.loads(corpo.decode("utf-8")).get("units", [])) if estado == 200 else set()
    unidades.add(unidade)
    indice = json.dumps({"units": sorted(unidades)}).encode("utf-8")
    estado, corpo = supabase(url, chave, "POST", f"/storage/v1/object/{BUCKET}/{INDICE}", indice)
    if estado not in (200, 201):
        raise Parar(f"Audios enviados, mas o indice nao foi atualizado ({estado}): {corpo[:120]!r}")
    print(f"[U{unidade}] enviado: {len(fila)} arquivos; quiz em audio no app para as unidades {sorted(unidades)}")


def unidades_do_lote(texto):
    saida = []
    for parte in texto.split(","):
        if "-" in parte:
            a, b = parte.split("-")
            saida += list(range(int(a), int(b) + 1))
        elif parte.strip():
            saida.append(int(parte))
    return saida


def main():
    p = argparse.ArgumentParser(description="Gera o quiz em audio de uma unidade do REPA Exam.")
    p.add_argument("perguntas", nargs="?", help="arquivo .json com as perguntas, ex.: u12_foco.json")
    p.add_argument("--lote", help='unidades em sequencia, lidas do Supabase, ex.: "1-11,14-21" (precisa de --env)')
    p.add_argument("--env", metavar=".env.local", help="arquivo com as chaves do Supabase, para --lote")
    p.add_argument("--lang", choices=["en", "es", "ambos"], default="ambos")
    p.add_argument("--modelo", default="eleven_v4", help="eleven_v4 (padrao, o mesmo das licoes) ou eleven_v3")
    p.add_argument("--saida", default="saida_quiz")
    p.add_argument("--max", type=int, default=0, help="so as N primeiras perguntas (para testar gastando pouco)")
    p.add_argument("--max-pedidos", type=int, default=0, help="para depois de N pedidos novos; rode de novo para continuar")
    p.add_argument("--paralelo", type=int, default=4, help="pedidos ao mesmo tempo (padrao 4)")
    p.add_argument("--tempo", type=int, default=0, help="para depois de N segundos; rode de novo para continuar")
    p.add_argument("--dry-run", action="store_true", help="so mostra o plano e o custo")
    p.add_argument("--simular", action="store_true", help="tons no lugar das vozes, sem gastar creditos (precisa de ffmpeg)")
    p.add_argument("--subir", metavar=".env.local", help="depois de gerar, envia ao Supabase usando as chaves deste arquivo")
    args = p.parse_args()
    if not args.perguntas and not args.lote:
        p.error("informe um arquivo de perguntas ou --lote")
    if args.lote and not args.env:
        p.error("--lote precisa de --env")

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

    prazo = time.time() + args.tempo if args.tempo else float("inf")
    pausa = "PAUSA: rode o mesmo comando de novo para continuar; nada e cobrado duas vezes."

    try:
        if args.lote:
            url, chave_sb = ler_env(args.env)
            registro = os.path.join(args.saida, "enviados.json")
            enviados = json.load(open(registro)) if os.path.exists(registro) else []
            for unidade in unidades_do_lote(args.lote):
                if unidade in enviados:
                    continue
                arquivo = os.path.join(args.saida, f"u{unidade}_foco.json")
                if os.path.exists(arquivo):
                    dados = json.load(open(arquivo, encoding="utf-8"))
                else:
                    dados = perguntas_do_foco(url, chave_sb, unidade)
                    if not dados["questions"]:
                        print(f"[U{unidade}] sem perguntas no modo Foco; pulando")
                        continue
                    if not args.dry_run:
                        os.makedirs(args.saida, exist_ok=True)
                        with open(arquivo, "w", encoding="utf-8") as f:
                            json.dump(dados, f, ensure_ascii=False, indent=1)
                if not gerar_unidade(args, dados, langs, chave, prazo):
                    print(pausa)
                    sys.exit(3)
                if args.dry_run:
                    continue
                # O envio leva perto de um minuto: se nao cabe nesta rodada, fica para a proxima.
                if time.time() > prazo - 50:
                    print(pausa)
                    sys.exit(3)
                subir(args, dados, langs, url, chave_sb)
                enviados.append(unidade)
                with open(registro, "w") as f:
                    json.dump(enviados, f)
            print("LOTE COMPLETO." if not args.dry_run else "Nada foi gerado nem cobrado.")
            return

        with open(args.perguntas, encoding="utf-8") as f:
            dados = json.load(f)
        completo = gerar_unidade(args, dados, langs, chave, prazo)
        if args.dry_run:
            print("Nada foi gerado nem cobrado.")
            return
        if not completo:
            print(pausa)
            sys.exit(3)
        if args.max:
            print(f"Atencao: --max {args.max} gerou so parte da unidade. Rode sem --max antes de --subir.")
            if args.subir:
                sys.exit("Envio cancelado por causa do --max.")
        if args.subir:
            subir(args, dados, langs, *ler_env(args.subir))
    except Parar as motivo:
        print(f"PAROU: {motivo}")
        sys.exit(4)


if __name__ == "__main__":
    main()
