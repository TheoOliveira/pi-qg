<div align="center">

# pi-qg

**Os modelos do [Quebra-Galho](https://www.quebragalho.dev) dentro do [Pi](https://pi.dev), com uma chave só.**

[![CI](https://github.com/TheoOliveira/pi-qg/actions/workflows/ci.yml/badge.svg)](https://github.com/TheoOliveira/pi-qg/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/TheoOliveira/pi-qg)](https://github.com/TheoOliveira/pi-qg/releases)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green)](LICENSE)

[Instalação](#instalação) · [Uso](#uso) · [Configuração](#configuração) · [Problemas comuns](#problemas-comuns) · [English](#english)

</div>

O Pi é um agente de programação para o terminal. O Quebra-Galho é um gateway brasileiro que dá acesso a modelos de vários laboratórios, com pagamento em reais. Esta extensão liga os dois, sem você precisar escrever o `models.json` à mão.

- **Catálogo sempre atual.** Os modelos vêm da API do Quebra-Galho, filtrados pela sua chave.
- **Login pelo próprio Pi.** Use `/login` ou uma variável de ambiente.
- **Cache de prompt.** Cada conversa leva um identificador estável, o que ajuda a reduzir o custo.

## Instalação

Você precisa do [Pi](https://pi.dev) e de uma [chave de API do Quebra-Galho](https://app.quebragalho.dev/api-keys).

```bash
pi install git:github.com/TheoOliveira/pi-qg@v0.1.0
```

Para testar sem instalar:

```bash
pi -e git:github.com/TheoOliveira/pi-qg@v0.1.0
```

## Uso

1. Abra o `pi`, rode `/login` e escolha **Quebra-Galho** para salvar a chave. Se preferir, defina a variável antes de abrir:

   ```bash
   export QUEBRAGALHO_API_KEY="sua-chave"
   ```

2. Escolha um modelo com `/model`.

Depois disso, também dá para usar direto do terminal:

```bash
pi --list-models quebragalho
pi --model quebragalho/<id-do-modelo> "explique este projeto"
```

| Comando | O que faz |
|---|---|
| `/login` | Salva a chave de API |
| `/model` | Escolhe o modelo |
| `/qg` | Atualiza o catálogo do Quebra-Galho na hora |

## Configuração

| Variável | Para que serve |
|---|---|
| `QUEBRAGALHO_API_KEY` | Chave de API. Uma chave salva com `/login` tem prioridade. |
| `QUEBRAGALHO_BASE_URL` | Troca o endereço da API. O padrão é `https://api.quebragalho.dev/v1`. |

Quando a API não informa os limites de um modelo, a extensão assume 128 mil tokens de contexto e 16.384 de saída. Para corrigir um modelo, use `modelOverrides` no [`models.json` do Pi](https://pi.dev/docs/latest/models).

## Problemas comuns

- **Nenhum modelo aparece com `pi -p` ou `--list-models`.** Na primeira vez, abra o `pi` normalmente para ele baixar o catálogo.
- **HTTP 401.** Confira a chave no [painel](https://app.quebragalho.dev/api-keys).
- **HTTP 402.** O saldo acabou ou o modelo exige saldo recarregado. Veja a [cobrança](https://app.quebragalho.dev/billing).
- **A API não responde.** Consulte o [status](https://app.quebragalho.dev/status).

## Desenvolvimento

```bash
git clone https://github.com/TheoOliveira/pi-qg
cd pi-qg
npm ci --ignore-scripts
npm run check
pi -e .
```

Os testes abrem o Pi de verdade contra um servidor local, então não gastam saldo.

## Links

- Quebra-Galho: [site](https://www.quebragalho.dev), [documentação](https://www.quebragalho.dev/docs), [modelos e preços](https://www.quebragalho.dev/#modelos)
- Pi: [site](https://pi.dev), [repositório](https://github.com/earendil-works/pi)
- Este projeto: [versões](https://github.com/TheoOliveira/pi-qg/releases), [mudanças](CHANGELOG.md), [relatar um problema](https://github.com/TheoOliveira/pi-qg/issues)

## English

`pi-qg` adds [Quebra-Galho](https://www.quebragalho.dev/en/docs), a Brazilian LLM gateway, as a provider in the [Pi](https://pi.dev) coding agent. Install it with `pi install git:github.com/TheoOliveira/pi-qg@v0.1.0`, open `pi`, run `/login` and choose **Quebra-Galho** (or set `QUEBRAGALHO_API_KEY`), then pick a model with `/model`. Run `/qg` to refresh the model catalog.

## Licença

[MIT](LICENSE). Projeto da comunidade, feito por [Théo Oliveira](https://github.com/TheoOliveira).
