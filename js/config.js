// Настройки сайта. Менять только значения в кавычках.
window.SITE = {
  // Адрес приёма заявок в воркере бота-секретаря (Cloudflare Workers).
  // Если адрес пустой или воркер не ответил, форма предлагает написать в Telegram.
  formEndpoint: 'https://secretary-mk.mike182277.workers.dev/lead',
  // Рабочий Telegram без «@»: запасная ссылка, если заявка не отправилась.
  telegram: 'KachalkinPRO'
};
