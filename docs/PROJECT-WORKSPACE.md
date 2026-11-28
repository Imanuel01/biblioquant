# Workspace de pesquisa — v1.3.0

Após autenticação, `/` abre as cinco etapas: Projeto, Busca, Bases, Importação e Resultados. `/dashboard` redireciona para `/`. O servidor verifica a identidade com `auth.getUser()`.

A biblioteca Meus projetos permite criar, abrir, renomear e excluir pesquisas. O Supabase é a fonte principal; RLS restringe registros ao proprietário. Título, pergunta, conceitos, bases, contagens, registros importados e progresso são persistidos. O salvamento automático aguarda 700 ms e confirma a escrita antes de indicar sucesso. Atualizações e exclusões usam revisão esperada; conflitos não são mesclados automaticamente. O logout tenta concluir a gravação antes de encerrar a sessão.

Rascunhos e seleção do projeto ativo utilizam `sessionStorage` por conta. Projetos locais da v1.2.3 podem ser copiados pela opção Importar projetos deste navegador, sem sobrescrever IDs existentes. Dados anônimos anteriores não são importados automaticamente. Não há sincronização em tempo real nem garantia de recuperação após fechamento da aba; aguarde a confirmação de salvamento ou exporte o rascunho em caso de falha.

A API de IA exige autenticação e cotas persistentes. O indicador da sidebar consulta o consumo sem reservar chamadas. As exportações incluem Excel e Word na matriz de buscas e CSV dos registros únicos. Não há tela de edição de perfil ou exclusão autônoma de conta; solicitações de privacidade devem ser encaminhadas ao responsável.

## Validação manual

1. Sem sessão, abrir `/` e verificar o redirecionamento para login.
2. Criar duas pesquisas, editar, alternar, renomear e excluir uma pesquisa de teste; conferir as alterações após recarregar.
3. Abrir a mesma conta em outro navegador e conferir dados e etapa.
4. Entrar em outra conta e confirmar ausência das pesquisas da primeira.
5. Editar a mesma revisão em duas abas e verificar conflito sem sobrescrita automática.
6. Simular falha de rede, recuperar rascunho e testar a interface em tela estreita.

Consulte [persistência](CLOUD-PERSISTENCE.md), [segurança](../SECURITY.md) e [roteiro de validação](RELEASE-VALIDATION.md).
