export default {
  extends: ['@commitlint/config-conventional'],
  // Os assuntos deste repositório são frases longas de propósito: o limite de tamanho fica de fora.
  rules: {
    'header-max-length': [0],
    // Assuntos podem começar com nome próprio, sigla ou nome de tecla (ADR, GET, Esc).
    'subject-case': [0],
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
  },
}
