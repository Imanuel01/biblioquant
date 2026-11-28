# Segurança

Não publique segredos em commits, logs ou issues. Comunique problemas de segurança em canal privado ao responsável pelo projeto; evite divulgar credenciais ou dados de participantes. Revogue e substitua chaves expostas.

## Controles implementados na v1.0.8

- Chave de IA no servidor; `.env.local` não versionado. Validação Zod, Content-Type, origem, tamanho de corpo e respostas estruturadas.
- Limites em memória: 20 solicitações por chave de cliente e 100 totais por instância por janela de dez minutos. Identificação por primeiro valor de x-forwarded-for ou fallback local.
- Timeout de 30 s e bloqueio de redirecionamentos no provedor.
- RIS limitado a 20 arquivos e 10 MiB por operação; validação estrutural de dados locais.
- Escape de CSV para reduzir interpretação de fórmulas; principais células de texto no Excel tipadas como String.
- Cabeçalhos: nosniff, DENY, strict-origin-when-cross-origin, restrições de câmera/microfone/geolocalização e CSP com frame-ancestors, object-src e base-uri. X-Powered-By desativado.

## Riscos residuais

Não há autenticação obrigatória, contador distribuído ou garantia de confiança no cabeçalho de IP. Ausência de Origin é aceita; clientes não navegador podem acessar a rota. Limites reiniciam entre instâncias e não são um teto de gastos. Antes de exposição pública com chave própria, implante controle de acesso, limitação compartilhada e controles de consumo. CSP é parcial, sem restrição explícita de scripts. LocalStorage é acessível a scripts da mesma origem e não é backup; na v1.1.0, uma falha de restauração suspende o salvamento automático até confirmação de um novo projeto. Não há recuperação automática. O limite RIS é por importação e não limita o acúmulo de registros. Não se garante proteção universal contra fórmulas em todos os leitores de planilhas.

Auditoria npm sem alertas não prova ausência de vulnerabilidades. Revise dependências periodicamente, rode testes e valide configurações da hospedagem. Não use `npm audit fix --force` sem avaliação de compatibilidade.
