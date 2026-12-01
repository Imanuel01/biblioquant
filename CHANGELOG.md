# Histórico de versões

## v1.4.0 — PubMed como base opcional
- PubMed disponível na seleção de bases, com consulta em [tiab] (título e resumo) e passo a passo de busca e exportação.
- Importação de arquivos .nbib (formato MEDLINE, “Send to” → “Citation manager”), com o mesmo tratamento de duplicatas e indicadores dos arquivos RIS.
- Tabela de combinações em Word ajusta a largura das colunas quando há quatro bases.
- Quatro casos unitários novos (consulta, leitura do .nbib, detecção de formato com remoção de duplicata entre bases e erro de formato).

## v1.3.1 — Revisão documental (proposta)
- Alinhamento da documentação à implementação acadêmica e gabarito de validação RIS.
- Sem alterações funcionais ou novas dependências.

## v1.3.0 — Versão acadêmica
- Contagem de autores e palavras-chave por publicação; aviso de registros RIS sem título; rejeição de anos inválidos nos indicadores e grupos vazios nas consultas.
- Seis regressões bibliométricas adicionais; documentação, segurança e roteiro de validação atualizados.
- Indicador de cotas sincronizado com o horário do PostgreSQL e atualização durante solicitações.
- Exportação acadêmica Excel e Word, com tabela de resultados em grade completa.
- 114 casos unitários definidos no código final; a última execução integral registrada na conversa antes desses ajustes confirmou 110 casos.

## v1.2.5
- API de IA autenticada, cotas persistentes e indicador na sidebar.

## v1.2.4
- Persistência Supabase, controle de revisão, recuperação de rascunhos e migração local.

## v1.2.3
- Biblioteca de múltiplos projetos por conta.

## v1.2.2
- Autenticação simplificada para avaliação acadêmica, sem confirmação ou recuperação por e-mail.

## v1.2.1
- Interface de login e cadastro.

## v1.2.0
- Infraestrutura Supabase Auth, RLS e tabelas de projetos/perfis.

## v1.1.0 — Versão consolidada do TCC
- Sincronização da versão do pacote e do lockfile.
- Suspensão do salvamento automático após falha de restauração, com confirmação explícita para reiniciar.
- Três casos adicionais de teste de restauração (46 casos previstos).
- Ajuste de orientação na etapa de busca e atualização da documentação.

## v1.0.9 — Documentação e qualidade
- Documentação técnica, instruções de instalação, segurança, testes e workflow de CI.

## v1.0.8 — Segurança e dependências
- Atualizações de manutenção, correção dos alertas de dependências e reforço de API, importação, exportações e persistência.
- 43 testes aprovados no ambiente local; nenhuma vulnerabilidade reportada pelo npm naquela execução.

## v1.0.7 — Estado e persistência
- Quatro hooks personalizados, configuração do wizard e módulo de armazenamento; seis novos testes (35 no total).

## v1.0.6 — Núcleo bibliométrico
- Nove módulos especializados e fachada de compatibilidade; 29 testes.

## v1.0.5 — CSS
- 16 módulos CSS e arquivo central de imports; 29 testes.

## v1.0.4 — Interface
- Extração das cinco etapas em componentes; 29 testes.

## v1.0.3 — Legado
- Remoção de wrappers de busca e adaptação dos testes; 29 testes.

## v1.0.2 — Código morto
- Remoção de arquivos de template e seletores sem uso; 29 testes.

## v1.0.1 — Dependências
- Remoção de quatro dependências diretas sem uso; 29 testes.

## v1.0.0 — Baseline
- Registro da versão de referência, com 29 testes aprovados.

Até v1.0.9, as tags do roadmap eram independentes do campo version do package.json. A partir da v1.1.0, os campos de versão do pacote e do lockfile são sincronizados com a release. O histórico foi reconstruído a partir dos registros de desenvolvimento; não implica que todos os deploys tenham sido verificados.
