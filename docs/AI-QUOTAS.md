# Cotas de IA — v1.2.5

A rota POST /api/suggest exige uma sessão válida (getUser no servidor), rejeita usuários anônimos e mantém as validações de origem, formato e tamanho. Só após validar o pedido reserva uma tentativa pela função reserve_ai_request. Se a reserva não puder ser confirmada, não chama o provedor.

## Configuração

Aplique a migração versionada se ela ainda não estiver no ambiente de destino. No projeto hospedado do BiblioQuant ela já foi aplicada. Crie uma secret key específica no painel Supabase (Settings > API Keys) e configure SUPABASE_SECRET_KEY em .env.local e nas variáveis de servidor da Vercel; nunca use NEXT_PUBLIC_ nem compartilhe a chave. Esta credencial é privilegiada e ignora RLS, por isso deve ficar restrita ao backend. Não substitua a publishable key existente. Mantenha OPENAI_API_KEY no servidor.

## Regras

5 tentativas em janela móvel de 60 segundos por usuário, 30 por usuário por dia UTC, 500 globais por dia UTC. O bloqueio transacional serializa a reserva, não a chamada de IA. Uma tentativa aceita conta mesmo que o provedor falhe; não são feitas reservas para payloads inválidos ou ausência de configuração. O registro contém ID, usuário e instante, sem texto, chave ou conteúdo da resposta. A exclusão de uma conta remove sua associação aos registros, preservando a contagem global. Defina uma política de retenção antes da avaliação e remova registros antigos após o período necessário; não há expurgo automático nesta versão.

A função usa SECURITY INVOKER. Apenas service_role tem execução e acesso de leitura/inserção à tabela; anon e authenticated não têm acesso. RLS está habilitado. A identidade é obtida da sessão validada, nunca do corpo da solicitação. O backend retorna 401 para sessão inválida, 429 para cotas excedidas e 503 para falha na reserva/configuração. Não há fallback que contorne a cota.

As cotas são limites de solicitações, não de tokens ou de custo monetário. Contas sem verificação de e-mail podem ser multiplicadas; a cota global limita o impacto, mas não impede abuso de disponibilidade. Restrinja a avaliação a participantes conhecidos e monitore a conta do provedor.

## Teste manual

1. Sem sessão, envie um POST válido e confirme HTTP 401; não deve gerar reserva.
2. Com sessão e chaves configuradas, solicite sugestões e confira o registro em ai_request_usage no painel administrativo.
3. Faça seis pedidos válidos em menos de 60 segundos (sem reservas anteriores): o sexto deve retornar 429. Teste usando uma conta de teste.
4. Confirme que outro usuário possui sua própria cota. Teste falha de configuração em ambiente local, sem expor a chave.
5. Execute lint, test, build e audit antes de publicar. Os testes unitários simulam Auth e RPC; o teste SQL verifica permissões e limites com rollback, sem chamar o provedor.

### Indicador de consumo

A sidebar consulta `/api/ai/usage` com a sessão autenticada. O servidor usa a chave privada para consultar apenas os registros do usuário e o estado agregado do limite global. A leitura não reserva cota nem chama a OpenAI. O indicador atualiza após solicitações, ao retornar à aba e a cada 15 segundos enquanto visível. O relógio local monotônico é usado para exibir o tempo restante estimado; a decisão final continua sendo a reserva atômica no banco. O dia reinicia à meia-noite UTC (21h de Brasília). Falhas de leitura não são apresentadas como cota zero.

The usage endpoint reads the server-only `get_ai_usage_snapshot` RPC using PostgreSQL time. The sidebar refreshes after each request, during pending requests, periodically and at the next rolling-window expiry.
