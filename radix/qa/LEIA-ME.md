# Revisor pré-render • Radix

Antes de renderizar, liste no comando somente o elenco que aparecerá no episódio:

```sh
node radix/qa/guard.mjs plan morador-radix
node radix/qa/render-oficial.mjs morador-radix -- python render.py
```

O segundo comando sai com código 2 sem chamar o renderizador se faltar uma aprovação atual. Para usar no pipeline de produção, substitua a chamada direta ao render pelo segundo comando no CI do episódio. A captura para prévia pode rodar sem aprovação. Não se deve cadastrar aprovações de personagens que não foram vistos.

Abra **`/radix/qa/review.html?personagem=morador-radix`** a partir da prévia correta. O quadro carrega a mesma geometria, malha, rig e animação da cena; não é uma imagem gerada nem consulta externa. Ele gera 10 quadros (frente, ¾ dos dois lados e perfis, em repouso e saudação), com rosto e corpo. O teste automático usa raios em direção aos pontos dos olhos, procurando malhas marcadas como cabelo na frente. Perfis e erros como furos, interseções fora do olho ou pose estranha precisam de avaliação visual. Falta de marcadores bloqueia; o teste não se declara concluído quando não há evidência.

O agente/revisor marca os três itens em cada quadro. Depois, baixe o JSON de aprovação no quadro e confira a revisão:

```sh
node radix/qa/guard.mjs approve /caminho/Aprovacao-morador-radix.json
node radix/qa/guard.mjs check morador-radix
```

A aprovação fica em `radix/qa/aprovacoes/`. Versione o relatório após revisão autorizada. Quando uma fonte registrada muda, o hash invalida somente personagens que dependem dela (ou todos os que usam uma malha/protocolo compartilhado alterado). Não há aprovação automática nem revisão forçada de personagens que não mudaram. Para cada novo personagem, registre suas fontes em `elenco.json` e conecte um adaptador apropriado no quadro. Um relatório é um registro técnico de revisão, não autenticação de usuários.

Validação: `node --test radix/qa/protocolo.test.mjs`.
