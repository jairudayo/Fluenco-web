import { Resend } from 'resend';

const resend = new Resend('re_xxxxxxxxx'); // Substitua pela sua chave real

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    const { data, error } = await resend.emails.send({
      from: 'onboarding@resend.dev', // Substitua pelo seu domínio verificado
      to,
      subject,
      html,
    });

    if (error) {
      console.error('Erro ao enviar e-mail:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err) {
    console.error('Erro:', err);
    return { success: false, error: err };
  }
};

// Exemplo de uso para confirmação de professor
export const sendProfessorConfirmationEmail = async (email: string, nome: string, confirmationLink: string) => {
  const subject = 'Confirme seu cadastro no Fluenco';
  const html = `
    <p>Olá ${nome},</p>
    <p>Obrigado por se cadastrar como professor no Fluenco!</p>
    <p>Clique no link abaixo para confirmar seu e-mail e ativar sua conta:</p>
    <a href="${confirmationLink}">Confirmar conta</a>
    <p>Após a confirmação, sua conta entrará em análise pela equipe Fluenco.</p>
    <p>Atenciosamente,<br>Equipe Fluenco</p>
  `;

  return sendEmail(email, subject, html);
};