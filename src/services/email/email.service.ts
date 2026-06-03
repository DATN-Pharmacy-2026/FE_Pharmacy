import emailjs, { type EmailJSResponseStatus } from '@emailjs/browser';

import { emailjsConfig } from '../../config/emailjs.config';

export type EmailTemplateParams = Record<string, unknown>;

type EmailTemplateKey = keyof typeof emailjsConfig.templates;

const templateEnvKeys: Record<EmailTemplateKey, string> = {
  registerSuccess: 'VITE_EMAILJS_TEMPLATE_REGISTER_ID',
  forgotPassword: 'VITE_EMAILJS_TEMPLATE_FORGOT_PASSWORD_ID',
  orderSuccess: 'VITE_EMAILJS_TEMPLATE_ORDER_SUCCESS_ID',
  chatbotTicket: 'VITE_EMAILJS_TEMPLATE_CHATBOT_TICKET_ID',
};

const requireConfigValue = (value: string | undefined, key: string): string => {
  if (!value) {
    throw new Error(`Missing EmailJS config: ${key}`);
  }

  return value;
};

const sendTemplateEmail = (
  templateKey: EmailTemplateKey,
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => {
  const serviceId = requireConfigValue(emailjsConfig.serviceId, 'VITE_EMAILJS_SERVICE_ID');
  const publicKey = requireConfigValue(emailjsConfig.publicKey, 'VITE_EMAILJS_PUBLIC_KEY');
  const templateId = requireConfigValue(
    emailjsConfig.templates[templateKey],
    templateEnvKeys[templateKey],
  );

  return emailjs.send(serviceId, templateId, templateParams, publicKey);
};

const sendOptionalTemplateEmail = (
  templateKey: EmailTemplateKey,
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => {
  if (!emailjsConfig.templates[templateKey]) {
    return Promise.resolve({
      status: 0,
      text: `EmailJS template ${templateEnvKeys[templateKey]} is not configured; skipped.`,
    } as EmailJSResponseStatus);
  }

  return sendTemplateEmail(templateKey, templateParams);
};

export const sendRegisterSuccessEmail = (
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => sendTemplateEmail('registerSuccess', templateParams);

export const sendForgotPasswordEmail = (
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => sendTemplateEmail('forgotPassword', templateParams);

export const sendOrderSuccessEmail = (
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => sendOptionalTemplateEmail('orderSuccess', templateParams);

export const sendChatbotTicketEmail = (
  templateParams: EmailTemplateParams,
): Promise<EmailJSResponseStatus> => sendOptionalTemplateEmail('chatbotTicket', templateParams);

export const emailService = {
  sendRegisterSuccessEmail,
  sendForgotPasswordEmail,
  sendOrderSuccessEmail,
  sendChatbotTicketEmail,
};
