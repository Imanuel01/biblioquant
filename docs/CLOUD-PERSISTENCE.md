# Persistência em nuvem — v1.3.0

A tabela `public.projects` existente é a fonte principal. A aplicação usa a chave publicável e a sessão do pesquisador, com RLS de proprietário. A tabela foi criada na migração inicial; as migrações posteriores de IA são descritas em [SUPABASE.md](SUPABASE.md). O payload JSONB armazena os dados bibliométricos e as colunas separadas mantêm o título, pergunta, etapas e revisão. Os arquivos RIS originais não são enviados: somente registros extraídos e nomes de arquivos.

- O salvamento aguarda 700 ms após alterações; operações de biblioteca e logout solicitam gravação imediata. As escritas são serializadas e confirmadas individualmente. O indicador só mostra sucesso após confirmação.
- Atualizações e exclusões filtram ID, proprietário e revisão. Uma revisão divergente bloqueia novas gravações nesta sessão; exporte o rascunho e recarregue. Não há merge automático. Operações de múltiplas linhas não são transações atômicas.
- A etapa ativa por dispositivo fica no sessionStorage. Rascunhos pendentes ficam nessa mesma aba, sujeitos à quota do navegador; o fechamento da aba pode perdê-los. Exporte se houver falha. Ao recarregar, é possível exportar, recuperar como cópias ou descartar explicitamente.
- Em Meus projetos, use Importar projetos deste navegador para copiar projetos locais da v1.2.3 da conta atual. IDs existentes são ignorados, e o armazenamento anterior não é apagado. Dados anônimos de versões anteriores não são importados automaticamente. Uma importação repetida após exclusão pode recriar um projeto se solicitada explicitamente.
- Não há sincronização em tempo real, modo offline completo ou garantia de envio no fechamento da aba. Aguarde Salvo na nuvem antes de sair. Não use dados sensíveis durante os testes acadêmicos.

## Validação manual
1. Cadastro/login, criação, edição, etapas e importação RIS; aguarde confirmação.
2. Abra outro navegador com a mesma conta; confirme dados e etapas.
3. Abra outra conta e confirme ausência dos projetos da primeira.
4. Importe projetos da v1.2.3; confirme ausência de sobrescrita e manutenção dos dados locais.
5. Edite o mesmo projeto em duas abas; confirme conflito na segunda gravação concorrente.
6. Desconecte a rede, edite, reconecte e tente salvar novamente; teste exportação e recuperação de rascunho.
7. Renomeie/exclua, recarregue, verifique a alteração; logout deve aguardar a gravação.
