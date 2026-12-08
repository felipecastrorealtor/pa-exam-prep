// Password-reset email, sent by app/api/forgot-password through Resend.
// Same look as supabase/email-templates/confirm-signup.html. The Supabase
// "Reset password" template (supabase/email-templates/reset-password.html) is
// the fallback when Resend fails — keep the two in step.

export const RESET_PASSWORD_SUBJECT =
  'Reset your password · Restablece tu contraseña — Real Estate PA Exam'

/** `link` comes from supabase.auth.admin.generateLink — an https URL. */
export function resetPasswordHtml(link: string): string {
  const safe = link.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#0f1117" style="background-color:#0f1117;margin:0;padding:0;width:100%">
  <tr>
    <td align="center" style="padding:32px 16px">

      <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0">
        Choose a new password for your account · Elige una contraseña nueva para tu cuenta
      </div>

      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="520" style="width:100%;max-width:520px">

        <tr>
          <td align="center" style="padding:0 0 24px">
            <img src="https://repaexam.com/logo.png" width="52" height="52" alt="Real Estate PA Exam" title="Real Estate PA Exam"
                 style="display:block;border:0;outline:none;text-decoration:none;width:52px;height:52px">
            <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;color:#e8eaf6;padding-top:10px;letter-spacing:-0.01em">
              Real Estate PA Exam
            </div>
          </td>
        </tr>

        <tr>
          <td bgcolor="#1a1d27" style="background-color:#1a1d27;border:1px solid #2e3350;border-radius:16px;padding:32px 28px">

            <img src="https://repaexam.com/mascot/email/ollie-key.png" width="120" height="120" alt=""
                 style="display:block;border:0;outline:none;text-decoration:none;width:120px;height:120px;margin:0 auto 12px">

            <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;line-height:1.3;font-weight:700;color:#e8eaf6;margin:0 0 20px;text-align:center">
              Reset your password<br>
              <span style="color:#9ba3c0;font-weight:600;font-size:17px">Restablece tu contraseña</span>
            </div>

            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#c3c9e0;margin:0 0 14px">
              We received a request to reset the password for your account. Tap the
              button below to choose a new one. The link expires in 1 hour and works once.
            </p>

            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#9ba3c0;margin:0 0 28px">
              Recibimos una solicitud para restablecer la contraseña de tu cuenta. Toca el
              botón de abajo para elegir una nueva. El enlace vence en 1 hora y sirve una sola vez.
            </p>

            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr>
                <td align="center" bgcolor="#5a7ff8" style="background-color:#5a7ff8;background-image:linear-gradient(135deg,#4f8ef7 0%,#7c5cfc 100%);border-radius:12px">
                  <a href="${safe}"
                     style="display:block;padding:15px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">
                    Reset password &nbsp;·&nbsp; Restablecer contraseña
                  </a>
                </td>
              </tr>
            </table>

            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#5c6380;margin:24px 0 0;text-align:center">
              Button not working? Copy this link into your browser.<br>
              ¿El botón no funciona? Copia este enlace en tu navegador.
            </p>
            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;margin:8px 0 0;text-align:center;word-break:break-all">
              <a href="${safe}" style="color:#4f8ef7;text-decoration:none">${safe}</a>
            </p>

          </td>
        </tr>

        <tr>
          <td style="padding:22px 12px 0">
            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.65;color:#5c6380;margin:0 0 10px;text-align:center">
              If you did not ask to reset your password, ignore this email —
              your password stays the same.
            </p>
            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.65;color:#4a5074;margin:0 0 16px;text-align:center">
              Si no pediste restablecer tu contraseña, ignora este correo —
              tu contraseña no cambia.
            </p>
            <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#5c6380;margin:0;text-align:center">
              <a href="https://repaexam.com" style="color:#5c6380;text-decoration:none">repaexam.com</a>
              &nbsp;·&nbsp;
              <a href="mailto:castrovisualstudio@gmail.com" style="color:#5c6380;text-decoration:none">Contact support</a>
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
`
}
