const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

async function enviarConfirmacao({ email, nome, alimento, quantidade, ponto, slot }) {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === 're_sua_chave_aqui') {
    console.log(`[EMAIL] Simulando envio para ${email} — configure RESEND_API_KEY para enviar de verdade.`);
    return;
  }

  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: '✅ Sua doação foi confirmada — FoodShare',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: auto;">
          <h2 style="color: #2d6a4f;">Doação confirmada! 🌱</h2>
          <p>Olá, <strong>${nome}</strong>!</p>
          <p>Sua solicitação de doação foi <strong>confirmada</strong> pela prefeitura.</p>
          <table style="width:100%; border-collapse: collapse; margin: 1rem 0;">
            <tr><td style="padding: 8px; background: #f0faf4;"><strong>Alimento</strong></td><td style="padding: 8px;">${alimento}</td></tr>
            <tr><td style="padding: 8px; background: #f0faf4;"><strong>Quantidade</strong></td><td style="padding: 8px;">${quantidade}</td></tr>
            <tr><td style="padding: 8px; background: #f0faf4;"><strong>Ponto de entrega</strong></td><td style="padding: 8px;">${ponto}</td></tr>
            <tr><td style="padding: 8px; background: #f0faf4;"><strong>Horário</strong></td><td style="padding: 8px;">${slot}</td></tr>
          </table>
          <p>Obrigado por contribuir com o <strong>Fome Zero</strong>! 💚</p>
          <p style="color: #999; font-size: 12px;">FoodShare — Plataforma Municipal de Doação de Alimentos</p>
        </div>
      `,
    });
    console.log(`[EMAIL] Confirmação enviada para ${email}`);
  } catch (err) {
    console.error('[EMAIL] Erro ao enviar:', err.message);
  }
}

async function enviarRejeicao({ email, nome, alimento, ponto }) {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === 're_sua_chave_aqui') {
    console.log(`[EMAIL] Simulando rejeição para ${email}`);
    return;
  }

  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Atualização sobre sua doação — FoodShare',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: auto;">
          <h2 style="color: #c0392b;">Solicitação não confirmada</h2>
          <p>Olá, <strong>${nome}</strong>.</p>
          <p>Infelizmente sua solicitação de doação de <strong>${alimento}</strong> 
          no ponto <strong>${ponto}</strong> não pôde ser confirmada desta vez.</p>
          <p>Tente novamente escolhendo outro horário disponível.</p>
          <p style="color: #999; font-size: 12px;">FoodShare — Plataforma Municipal de Doação de Alimentos</p>
        </div>
      `,
    });
  } catch (err) {
    console.error('[EMAIL] Erro ao enviar:', err.message);
  }
}

module.exports = { enviarConfirmacao, enviarRejeicao };