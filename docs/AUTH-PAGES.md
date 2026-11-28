# Login e cadastro — escopo acadêmico — v1.3.0

Login e cadastro usam Supabase Auth com cliente SSR. O cadastro com nome, e-mail e senha inicia uma sessão sem confirmação por e-mail. O e-mail é um identificador não verificado, não uma prova de identidade. A senha e os campos continuam validados; o servidor verifica getUser na ferramenta em `/`, rejeita usuários anônimos e preserva as políticas RLS do banco. Logout local preservado.

## Configuração

No Supabase, mantenha o provedor Email ativo e desative Confirm email para a avaliação acadêmica controlada. Não é necessário SMTP. Não compartilhe chaves privadas. Revise essa decisão antes de abrir a plataforma ao público.

## Validação

- npm run lint; npm run test; npm run build; npm audit.
- Cadastro com e-mail novo sem envio de mensagem, entrada imediata, atualização da página, logout e novo login.
- Sem sessão, `/` e `/dashboard` redirecionam a `/login`; /api/auth/status informa authenticated=false.
- Verifique senha inválida, e-mail malformado, senhas divergentes, cadastro duplicado e isolamento de perfis por RLS.

## Limitações

Não há verificação de titularidade do e-mail nem recuperação automática de senha. Use participantes conhecidos, contas de teste e dados não sensíveis; não trate e-mails como identidade comprovada. Se esquecer a senha, o participante deverá contatar o responsável; não redefina senhas com base apenas em um e-mail declarado. Confirmação e recuperação ficam fora desta entrega.

A ferramenta em `/` exige autenticação. `/dashboard` é um redirecionamento de compatibilidade. `/api/suggest` e `/api/ai/usage` exigem sessão válida. A persistência em nuvem usa RLS e a geração assistida respeita cotas persistentes. Consulte [workspace](PROJECT-WORKSPACE.md), [cotas](AI-QUOTAS.md) e [validação](RELEASE-VALIDATION.md) antes da coleta.
