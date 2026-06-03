export const emailjsConfig = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,

  templates: {
    registerSuccess: import.meta.env.VITE_EMAILJS_TEMPLATE_REGISTER_ID,
    forgotPassword: import.meta.env.VITE_EMAILJS_TEMPLATE_FORGOT_PASSWORD_ID,
    orderSuccess: import.meta.env.VITE_EMAILJS_TEMPLATE_ORDER_SUCCESS_ID,
    chatbotTicket: import.meta.env.VITE_EMAILJS_TEMPLATE_CHATBOT_TICKET_ID,
  },
};
