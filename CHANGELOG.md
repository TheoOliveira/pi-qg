# Changelog

## [0.1.0] - 2026-12-30

### Added

- Provedor `quebragalho` no Pi, com login por `/login` ou pela variável `QUEBRAGALHO_API_KEY`.
- Catálogo de modelos carregado de `/v1/models` e guardado para os próximos inícios.
- Cabeçalho `X-QG-Conversation-ID` em cada conversa, para aproveitar o cache de prompt.
- Comando `/qg` para atualizar o catálogo na hora.
