# Histórico de versões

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
