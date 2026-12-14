# Radix: cena e câmera
O Tour 3D do repositório é a fonte dos cenários. Nenhuma casa ou ruína foi substituída por imagem. O Último Morador usa a malha **e o esqueleto** do pioneiro do tour, com cabelo branco, barba, sobrancelhas, manto e pose próprios.

- **Tour normal:** /tour3d.html. Os controles antigos continuam disponíveis.
- **Editor de rascunho:** /tour3d.html?editar=radix. Abra o painel, toque no terreno ou digite X/Z e salve. Para mover uma construção já adicionada use o seletor da construção. O rascunho fica no navegador, não é a vila oficial.
- **Tomada vertical:** /tour3d.html?filme=radix. Use uma tela vertical. Para conferir/filmar o rascunho do editor no mesmo navegador, acrescente `&editar=radix`. Sem esse parâmetro se usa só o arquivo canônico.
- **Estado canônico:** radix/estado-inicial.json. Exportar do editor ou partir de um comentário aprovado e revisar a alteração antes de atualizar o arquivo.
- **Piloto de comentários:** no editor, importe o arquivo de teste abaixo. A ação rejeita pendências, repetições do ID do comentário e construções em cima da praça/ruínas. O teste não publica, não lê comentários sozinho e não precisa de credenciais.

```json
{"status":"aprovado","action":"construir","commentId":"demo-oficina-1","type":"oficina","name":"Oficina dos Pioneiros","x":82,"z":-30}
```

Os Reels futuros devem usar a mesma cena e a revisão do mundo escolhida para o episódio. Para reproduzir a tomada com o mundo correto, guardar esta revisão junto com o vídeo.
