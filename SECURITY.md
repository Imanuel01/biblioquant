# Segurança

Não publique segredos em commits, logs ou issues. Comunique problemas de segurança em canal privado ao responsável pelo projeto. Revogue e substitua credenciais expostas.

## Controles atuais

- Supabase Auth com validação da sessão no servidor; RLS por proprietário em projetos e perfis.
- `/api/suggest` exige usuário autenticado, valida origem, corpo e contrato Zod; reserva de cota atômica antes de chamar o provedor. Limites: 5/60 s, 30/dia por usuário, 500/dia global (UTC). Em falha da reserva, a IA não é chamada.
- A tabela de cotas não possui acesso para anon/authenticated; as funções `reserve_ai_request` e `get_ai_usage_snapshot` são SECURITY INVOKER, executáveis apenas pelo backend privilegiado. A ausência de políticas públicas nesta tabela é intencional.
- Chaves de IA e `SUPABASE_SECRET_KEY` somente no servidor; a chave publicável não é secreta. Timeout de 30 s e bloqueio de redirecionamentos no provedor.
- Limite de 20 arquivos RIS e 10 MiB por importação, validação de dados restaurados, revisões para conflitos e escape de fórmulas em CSV e células textuais explícitas na exportação Excel.
- Cabeçalhos de segurança: nosniff, DENY, política de referência, restrição de câmera/microfone/geolocalização e CSP parcial.

## Riscos residuais

A confirmação de e-mail foi dispensada para avaliação acadêmica: não há comprovação de titularidade, recuperação automática nem proteção contra criação de múltiplas contas. Use participantes conhecidos e dados não sensíveis. Confira a configuração de proteção contra senhas vazadas no Supabase. Cotas de chamadas não são teto financeiro. A CSP não restringe explicitamente scripts; dados pendentes no navegador não são criptografados nem backup. A cota de armazenamento e o tamanho total de um projeto não são garantidos pelo limite por importação. Não se garante proteção universal contra fórmulas em todos os leitores de planilhas.

Defina retenção, descarte e canal administrativo para solicitações dos participantes antes da coleta. A exclusão administrativa da conta remove projetos e perfil associados, mas não elimina cópias locais ou exportadas. Registros de cota perdem associação ao usuário; dados no provedor de IA estão sujeitos às suas condições de tratamento. Não solicite dados pessoais ou sigilosos nas perguntas.

Auditoria npm sem alertas não prova ausência de vulnerabilidades. Verifique dependências, RLS, configurações de hospedagem e testes de integração antes de liberar a aplicação. Consulte [cotas de IA](docs/AI-QUOTAS.md), [persistência](docs/CLOUD-PERSISTENCE.md) e [validação](docs/RELEASE-VALIDATION.md).
