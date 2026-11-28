# Contribuição

Use branches curtas e específicas derivadas de develop sincronizada com main. Preserve a interface pública de bibliometria, o formato de armazenamento e a acessibilidade; mudanças incompatíveis exigem migração e testes. Separe mudanças de comportamento de refatorações quando possível.

Antes do PR: `npm ci`, `npm run lint`, `npm run test`, `npm run build`, `npm audit`. Acrescente testes para correções e alterações de regras; não use credenciais reais na CI. Descreva alterações, testes executados e limitações. Valide o preview antes de promover para main. Registre mudanças no CHANGELOG. Atualize a versão do prompt quando mudar instruções de IA. Não versione `.env.local`, dados de participantes ou arquivos gerados de build.
