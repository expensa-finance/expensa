<h1><center>Expensa 💵</center></h1>
<p>Plataforma de gestão financeira pessoal que dispensa planilhas e formulários.
Para registrar um gasto, basta contar o que aconteceu, do jeito que você falaria com um amigo:
"Comi um hambúrguer de 40 reais no McDonald's". Uma inteligência artificial interpreta a frase,
identifica o valor, a data, o local e a categoria (neste caso, Alimentação) e lança tudo
automaticamente na plataforma.</p>


<h3>Como funciona</h3>
<p>O usuário pode registrar seus gastos de quatro formas:</p>
<ul>
  <li><b>Voz:</b> fala o gasto pelo microfone e a IA transcreve e categoriza.</li>
  <li><b>Texto:</b> escreve livremente, sem campos para preencher.</li>
  <li><b>Fotos e prints:</b> envia a foto de um cupom fiscal ou o print de um comprovante de PIX, e a IA lê e extrai as informações.</li>
  <li><b>WhatsApp:</b> conversa com o assistente do Expensa no próprio WhatsApp, por áudio ou texto, e os gastos vão direto para a conta, sem precisar abrir o app.</li>
</ul>

<p>Tudo o que é registrado aparece em um painel com saldo, entradas e saídas, gráficos por categoria
e a evolução dos gastos ao longo do tempo. Assim o usuário vê com clareza para onde o dinheiro
está indo.</p>


<h3>Rodar com Docker</h3>
<p>Sobe o banco (PostgreSQL), a API (Spring Boot) e o app (React servido pelo Nginx) de uma vez,
a partir da raiz do repositório. Precisa só do Docker.</p>
<ol>
  <li>Copie <code>.env.exemple</code> para <code>.env</code>, na raiz, e troque <code>POSTGRES_PASSWORD</code>.</li>
  <li>Rode <code>docker compose up -d --build</code>.</li>
  <li>Abra <a href="http://localhost:8080">http://localhost:8080</a> e crie uma conta.</li>
</ol>
<ul>
  <li>O app fala com a API pelo próprio Nginx (<code>/api</code>, mesma origem), como o cookie de sessão e o CSRF exigem.</li>
  <li>A API também fica em <code>http://localhost:8082</code>, para testar no Postman ou no curl, e o banco em <code>localhost:5433</code>. As portas mudam no <code>.env</code>.</li>
  <li>Para parar: <code>docker compose down</code>. Para apagar também o banco: <code>docker compose down -v</code>.</li>
  <li>Depois de mudar o código, rode de novo com <code>--build</code>.</li>
  <li>O registro por voz precisa de HTTPS ou <code>localhost</code>: no celular, use um túnel HTTPS (ver <code>docs/TAREFAS.md</code>).</li>
</ul>

