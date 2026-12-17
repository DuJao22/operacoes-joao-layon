"""Backend do Sistema de Operações João Layon — Flask, Render + SQLite Cloud.

O Muse alimenta o sistema via POST /api/operacao/eventos (token).
Variáveis (nunca no código/chat): SQLITECLOUD_CONNECTION_STRING,
OPERACOES_TOKEN, DATABASE_PATH, CORS_ORIGINS, PORT.
Sem SQLite Cloud configurado, usa SQLite local de reserva (efêmero no Render).
"""
import hmac
import os
import sqlite3
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS

FRENTES = [
    {"id": "micro-saas", "nome": "Micro SaaS 24 Horas", "canal": "@layon.dev · TikTok · YouTube Layon Dev",
     "papel": "Produto principal: formação para criar um Micro SaaS em 24 horas, R$ 39,90 no checkout oficial Kiwify.",
     "processo": ["Aula/conteúdo diário", "Comentário SAAS", "Direct consultivo + checklist", "Checkout oficial", "Venda"],
     "status": "Sprint de conversão ativo; série de login na Aula 20/22; monitor de leads a cada 10 min.",
     "proximo": "Fechar a série (Aulas 21-22) e converter o primeiro lead em venda confirmada.",
     "links": [{"rotulo": "Landing", "url": "https://lp-curso-saas.vercel.app"}]},
    {"id": "achadinhos", "nome": "Achadinhos", "canal": "@achadinhos_da_gringaa · @coruja.achouu",
     "papel": "Afiliados Shopee + Mercado Livre: minerar, vídeo POV profissional, Reel + Story com link.",
     "processo": ["Minerar produto", "Link de afiliado", "Vídeo POV", "Reel + Story nas 2 contas", "Comissão"],
     "status": "Rotina 3 produtos/dia; produto 22 aguardando vídeo POV.",
     "proximo": "Concluir o produto 22 e limpar a fila do Mercado Livre.",
     "links": [{"rotulo": "Site de achados", "url": "https://achadinhos-da-gringa-links.vercel.app"}]},
    {"id": "novelinhas", "nome": "Novelinhas Flix", "canal": "@novelinhas__flix · YouTube próprio",
     "papel": "Mini novelas, personagens falando as próprias falas: A Traição que Custou uma Fortuna.",
     "processo": ["Roteiro", "6 cenas com falas", "Montagem + legenda", "Post com gancho", "Seguidor volta"],
     "status": "Ep. 8 no ar; Ep. 9 roteirizado aguardando cota de vídeo; 3 episódios/dia.",
     "proximo": "Publicar o Ep. 9.",
     "links": [{"rotulo": "Instagram", "url": "https://www.instagram.com/novelinhas__flix"}]},
    {"id": "ja-ouviu", "nome": "Já Ouviu Essa?", "canal": "@jaouviuessa.oficial · TikTok · YouTube",
     "papel": "Fatos curiosos verificados com fonte, voz de documentário, 3 vídeos/dia.",
     "processo": ["Fato verificado", "Roteiro com gancho", "Narração Voz B", "Cenas acompanhando a fala", "Post 3 plataformas"],
     "status": "3 vídeos/dia TikTok e YouTube; Instagram aguardando conexão.",
     "proximo": "Conectar o Instagram e subir pendentes sem duplicar.",
     "links": [{"rotulo": "YouTube", "url": "https://www.youtube.com/@jaouviuessa.oficial"}]},
    {"id": "fabrica", "nome": "Fábrica Impossível", "canal": "YouTube @FabricaImpossivel",
     "papel": "Fábricas fictícias hiper-realistas, processos satisfatórios, ASMR industrial.",
     "processo": ["Tema", "Cenas do processo", "Montagem satisfatória", "Short publicado", "Audiência internacional"],
     "status": "11 Shorts publicados; rotina 3/dia.",
     "proximo": "Temas novos no mesmo universo.",
     "links": [{"rotulo": "YouTube", "url": "https://www.youtube.com/@FabricaImpossivel"}]},
    {"id": "contagem-pixel", "nome": "Contagem Pixel", "canal": "@contagempixel · YouTube · TikTok",
     "papel": "Cidade pixel de Contagem/MG: seguidor vira morador (nome+profissão); eleição para vereador aos 20 moradores.",
     "processo": ["Comentário nome+profissão", "Cadastro do morador", "Cidade atualiza", "Episódio", "Eleição aos 20"],
     "status": "Dia 2 nas 3 plataformas; backend Python no Render + webhook Meta assinado.",
     "proximo": "Chegar aos 20 moradores e abrir a eleição.",
     "links": [{"rotulo": "A cidade", "url": "https://contagem-pixel-cidade.vercel.app"}]},
]
PIPELINE = ["Conteúdo", "Post", "Comentário", "Direct / Lead", "Checkout", "Venda"]
ROTINA = [
    {"hora": "08:44", "oque": "Relatório diário dos canais"},
    {"hora": "09h", "oque": "Vídeo da manhã em cada frente"},
    {"hora": "10 min", "oque": "Monitores: leads e moradores"},
    {"hora": "15h", "oque": "Vídeo da tarde"},
    {"hora": "20h", "oque": "Vídeo da noite"},
]
IDS = {f["id"] for f in FRENTES}
TIPOS = {"publicacao", "lead", "venda", "morador", "status", "alerta", "nota"}

app = Flask(__name__)
_origins = ["https://operacoes-joao-layon.vercel.app", "http://localhost:5173",
            "http://localhost:3000", "http://127.0.0.1:5173"]
_origins += [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
CORS(app, resources={r"/api/*": {"origins": _origins}})

SCHEMA = """
CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frente TEXT NOT NULL, tipo TEXT NOT NULL, titulo TEXT NOT NULL,
    detalhe TEXT, link TEXT, criado_em TEXT NOT NULL
);
"""


def banco_nome():
    return "sqlite-cloud" if os.environ.get("SQLITECLOUD_CONNECTION_STRING", "").strip() else "sqlite-local"


def get_db():
    conn_str = os.environ.get("SQLITECLOUD_CONNECTION_STRING", "").strip()
    if conn_str:
        import sqlitecloud
        return sqlitecloud.connect(conn_str)
    path = os.environ.get("DATABASE_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "operacoes.db"))
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    try:
        for stmt in SCHEMA.split(";"):
            if stmt.strip():
                conn.execute(stmt)
        conn.commit()
    finally:
        conn.close()


def rows_to_dicts(cur):
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


@app.get("/health")
def health():
    return jsonify(status="ok", banco=banco_nome(), servico="operacoes-joao-layon-api")


@app.get("/api/operacao")
def operacao():
    return jsonify(frentes=FRENTES, pipeline=PIPELINE, rotina=ROTINA,
                   atualizado_em=datetime.now(timezone.utc).isoformat())


@app.get("/api/operacao/eventos")
def listar_eventos():
    limite = min(max(request.args.get("limite", 50, type=int) or 50, 1), 200)
    frente = request.args.get("frente", "").strip()
    conn = get_db()
    try:
        if frente:
            cur = conn.execute("SELECT * FROM eventos WHERE frente=? ORDER BY id DESC LIMIT ?", (frente, limite))
        else:
            cur = conn.execute("SELECT * FROM eventos ORDER BY id DESC LIMIT ?", (limite,))
        eventos = rows_to_dicts(cur)
    finally:
        conn.close()
    return jsonify(eventos=eventos, total=len(eventos))


@app.post("/api/operacao/eventos")
def criar_evento():
    token = os.environ.get("OPERACOES_TOKEN", "").strip()
    enviado = request.headers.get("X-Operacoes-Token", "")
    if not token or not hmac.compare_digest(enviado, token):
        return jsonify(erro="token inválido ou não configurado"), 401
    dados = request.get_json(silent=True) or {}
    frente = str(dados.get("frente", "")).strip()
    tipo = str(dados.get("tipo", "nota")).strip()
    titulo = str(dados.get("titulo", "")).strip()
    if frente not in IDS:
        return jsonify(erro="frente inválida", frentes=sorted(IDS)), 400
    if tipo not in TIPOS:
        return jsonify(erro="tipo inválido", tipos=sorted(TIPOS)), 400
    if not titulo or len(titulo) > 200:
        return jsonify(erro="titulo obrigatório (máx. 200)"), 400
    detalhe = str(dados.get("detalhe", "")).strip()[:1000] or None
    link = str(dados.get("link", "")).strip()[:500] or None
    if link and not link.startswith(("https://", "http://")):
        return jsonify(erro="link deve começar com http(s)://"), 400
    criado = datetime.now(timezone.utc).isoformat()
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO eventos (frente,tipo,titulo,detalhe,link,criado_em) VALUES (?,?,?,?,?,?)",
            (frente, tipo, titulo, detalhe, link, criado))
        conn.commit()
        evento_id = cur.lastrowid
    finally:
        conn.close()
    return jsonify(id=evento_id, frente=frente, tipo=tipo, titulo=titulo,
                   detalhe=detalhe, link=link, criado_em=criado), 201


try:
    init_db()
except Exception:
    pass  # health continua respondendo; erro aparece no primeiro uso

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")))
