export const SUPPORT_EMAIL = 'doloopchallenges@gmail.com'
export const supportMail = (subject?: string) =>
  'mailto:' + SUPPORT_EMAIL + (subject ? '?subject=' + encodeURIComponent(subject) : '')

// Official DELETUTO Instagram profile supplied by the owner.
export const INSTAGRAM_URL = 'https://www.instagram.com/deletuto.in/'
