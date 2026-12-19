# Fila assistida de contato pelo Instagram

## Intenção
Reduzir o primeiro contato com cada paróquia a colar e enviar, no computador ou no celular.

## Abordagens
1. **Fila assistida (escolhida):** o admin prepara tudo; a pessoa cola e envia.
2. Robô controlando o Instagram: descartado, risco de bloqueio do @buscamissa.
3. API oficial: não permite iniciar conversa; pode servir depois para respostas.

## Comportamento
- Página `/divulgacao/fila-instagram`, aberta por "Iniciar contatos"; herda os filtros da Divulgação.
- Um perfil por vez. Igrejas com o mesmo Instagram formam um único contato.
- Perfil que já recebeu contato por qualquer igreja não volta à fila.
- "Copiar e abrir direct": `instagram.com/m/` no computador, `ig.me/m/` no celular. "Abrir perfil" é a reserva.
- "Enviado, próxima" registra todas as igrejas do perfil. "Pular" vale só para a sessão.
- "Perfil inválido" grava evento Instagram com `Enviado = false`; se o perfil for corrigido, volta à fila.
- Quatro versões de mensagem, sempre com até 1000 caracteres.
- Aviso ao atingir 20 perfis no dia (horário de Brasília); não bloqueia.

## Fora do escopo
Envio automático, leitura de respostas, Facebook. Sem migration.

## Plano
1. API: `GET divulgacao/instagram/fila` e `POST divulgacao/instagram/registrar`, com testes.
2. Admin: mensagens, página da fila, botão e rota.
3. Verificar em largura de computador e de celular, com API simulada.
