"""
Generate the MultiDino project PDF document.
gareri-matheo-m2-dev-ynov-connect.pdf
"""

import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, black, white, Color
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Image,
    Table, TableStyle, KeepTogether, HRFlowable
)
from reportlab.platypus.flowables import Flowable

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "gareri-matheo-m2-dev-ynov-connect.pdf")

# --- Colors ---
PRIMARY = HexColor("#18181b")
ACCENT = HexColor("#6366f1")
MUTED = HexColor("#71717a")
LIGHT_BG = HexColor("#f4f4f5")
BORDER = HexColor("#e4e4e7")
GREEN = HexColor("#22c55e")
RED = HexColor("#ef4444")
AMBER = HexColor("#f59e0b")
WHITE = HexColor("#ffffff")
BLUE = HexColor("#3b82f6")
PURPLE = HexColor("#8b5cf6")

# --- Styles ---
styles = getSampleStyleSheet()

styles.add(ParagraphStyle(
    "CoverTitle", parent=styles["Title"],
    fontSize=42, leading=50, textColor=PRIMARY,
    alignment=TA_CENTER, spaceAfter=10,
    fontName="Helvetica-Bold",
))
styles.add(ParagraphStyle(
    "CoverSub", parent=styles["Normal"],
    fontSize=16, leading=22, textColor=MUTED,
    alignment=TA_CENTER, spaceAfter=6,
))
styles.add(ParagraphStyle(
    "H1", parent=styles["Heading1"],
    fontSize=26, leading=32, textColor=PRIMARY,
    spaceBefore=0, spaceAfter=14,
    fontName="Helvetica-Bold",
))
styles.add(ParagraphStyle(
    "H2", parent=styles["Heading2"],
    fontSize=18, leading=24, textColor=PRIMARY,
    spaceBefore=18, spaceAfter=8,
    fontName="Helvetica-Bold",
))
styles.add(ParagraphStyle(
    "H3", parent=styles["Heading3"],
    fontSize=14, leading=19, textColor=ACCENT,
    spaceBefore=12, spaceAfter=6,
    fontName="Helvetica-Bold",
))
styles.add(ParagraphStyle(
    "Body", parent=styles["Normal"],
    fontSize=10.5, leading=16, textColor=PRIMARY,
    alignment=TA_JUSTIFY, spaceAfter=6,
))
styles.add(ParagraphStyle(
    "BodyBold", parent=styles["Normal"],
    fontSize=10.5, leading=16, textColor=PRIMARY,
    fontName="Helvetica-Bold", spaceAfter=4,
))
styles.add(ParagraphStyle(
    "BulletItem", parent=styles["Normal"],
    fontSize=10.5, leading=16, textColor=PRIMARY,
    leftIndent=18, bulletIndent=6, spaceAfter=3,
))
styles.add(ParagraphStyle(
    "CodeBlock", parent=styles["Normal"],
    fontSize=9, leading=13, textColor=PRIMARY,
    fontName="Courier", leftIndent=12,
    spaceAfter=2, backColor=LIGHT_BG,
))
styles.add(ParagraphStyle(
    "SQL", parent=styles["Normal"],
    fontSize=8.5, leading=12, textColor=PRIMARY,
    fontName="Courier", leftIndent=8, spaceAfter=1,
))
styles.add(ParagraphStyle(
    "Caption", parent=styles["Normal"],
    fontSize=9, leading=13, textColor=MUTED,
    alignment=TA_CENTER, spaceAfter=12,
    fontName="Helvetica-Oblique",
))
styles.add(ParagraphStyle(
    "TableCell", parent=styles["Normal"],
    fontSize=9.5, leading=13, textColor=PRIMARY,
))
styles.add(ParagraphStyle(
    "TableHeader", parent=styles["Normal"],
    fontSize=9.5, leading=13, textColor=WHITE,
    fontName="Helvetica-Bold",
))
styles.add(ParagraphStyle(
    "TOCItem", parent=styles["Normal"],
    fontSize=12, leading=22, textColor=PRIMARY,
    leftIndent=10,
))
styles.add(ParagraphStyle(
    "SectionBadge", parent=styles["Normal"],
    fontSize=10, leading=14, textColor=ACCENT,
    fontName="Helvetica-Bold", spaceAfter=2,
))

# --- Helpers ---

class ColorBar(Flowable):
    """A colored horizontal bar."""
    def __init__(self, color, width, height=3):
        super().__init__()
        self.color = color
        self.bar_width = width
        self.bar_height = height

    def draw(self):
        self.canv.setFillColor(self.color)
        self.canv.roundRect(0, 0, self.bar_width, self.bar_height, 1.5, fill=1, stroke=0)

    def wrap(self, availWidth, availHeight):
        return self.bar_width, self.bar_height + 2


def section_header(num, title):
    """Section header with number badge + title."""
    return [
        Spacer(1, 4),
        ColorBar(ACCENT, 480, 3),
        Spacer(1, 8),
        Paragraph(f"<font color='#6366f1'>{num}.</font> {title}", styles["H1"]),
    ]


def make_table(headers, rows, col_widths=None):
    """Create a styled table."""
    header_cells = [Paragraph(h, styles["TableHeader"]) for h in headers]
    data = [header_cells]
    for row in rows:
        data.append([Paragraph(str(c), styles["TableCell"]) for c in row])

    w = col_widths or [480 / len(headers)] * len(headers)
    t = Table(data, colWidths=w, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9.5),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
        ("TOPPADDING", (0, 0), (-1, 0), 8),
        ("BACKGROUND", (0, 1), (-1, -1), WHITE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT_BG]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 1), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 6),
    ]))
    return t


def add_image(path, max_width=460, caption=None):
    """Add an image with optional caption."""
    elems = []
    if os.path.exists(path):
        img = Image(path)
        ratio = img.imageWidth / img.imageHeight
        w = min(max_width, img.imageWidth)
        h = w / ratio
        if h > 340:
            h = 340
            w = h * ratio
        img._restrictSize(w, h)
        elems.append(img)
        if caption:
            elems.append(Spacer(1, 4))
            elems.append(Paragraph(caption, styles["Caption"]))
    return elems


def priority_badge(level):
    colors = {
        "Must have": "#ef4444",
        "Should have": "#f59e0b",
        "Nice to have": "#22c55e",
    }
    c = colors.get(level, "#71717a")
    return f"<font color='{c}'><b>{level}</b></font>"


# --- Page templates ---
def on_page(canvas, doc):
    canvas.saveState()
    # Footer
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(2.5 * cm, 1.2 * cm, "MultiDino - Document de cadrage")
    canvas.drawRightString(A4[0] - 2.5 * cm, 1.2 * cm, f"Page {doc.page}")
    # Top accent line
    canvas.setStrokeColor(ACCENT)
    canvas.setLineWidth(2)
    canvas.line(2.5 * cm, A4[1] - 1.5 * cm, A4[0] - 2.5 * cm, A4[1] - 1.5 * cm)
    canvas.restoreState()


def on_cover(canvas, doc):
    pass  # No header/footer on cover


# --- Build document ---
doc = SimpleDocTemplate(
    OUT, pagesize=A4,
    leftMargin=2.5 * cm, rightMargin=2.5 * cm,
    topMargin=2.5 * cm, bottomMargin=2.5 * cm,
)

story = []

# ============================================================
# COVER PAGE
# ============================================================
story.append(Spacer(1, 80))
story.append(ColorBar(ACCENT, 200, 4))
story.append(Spacer(1, 20))
story.append(Paragraph("MultiDino", styles["CoverTitle"]))
story.append(Paragraph("Document de cadrage", styles["CoverSub"]))
story.append(Spacer(1, 16))
story.append(HRFlowable(width="60%", thickness=1, color=BORDER, spaceAfter=16))
story.append(Paragraph("Jeu web multijoueur inspire du Dino Chrome", styles["CoverSub"]))
story.append(Paragraph("4 joueurs - Temps reel - Dernier survivant", styles["CoverSub"]))
story.append(Spacer(1, 50))

cover_info = [
    ["<b>Module</b>", "Developpement d'application front/back"],
    ["<b>Etudiant</b>", "Matheo Gareri"],
    ["<b>Formation</b>", "M2 Dev - Ynov Connect"],
    ["<b>Date</b>", "24/04/2026"],
    ["<b>GitHub</b>", "github.com/..."],
]
cover_data = [[Paragraph(r[0], styles["TableCell"]), Paragraph(r[1], styles["TableCell"])] for r in cover_info]
cover_table = Table(cover_data, colWidths=[120, 340])
cover_table.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (0, -1), LIGHT_BG),
    ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ("LEFTPADDING", (0, 0), (-1, -1), 10),
    ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ("TOPPADDING", (0, 0), (-1, -1), 8),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
]))
story.append(cover_table)
story.append(PageBreak())

# ============================================================
# TABLE OF CONTENTS
# ============================================================
story.append(Paragraph("Sommaire", styles["H1"]))
story.append(Spacer(1, 10))
toc_items = [
    "1. Brief Projet",
    "    1.1 Presentation generale",
    "    1.2 Arborescence",
    "    1.3 Wireframes",
    "    1.4 Liste des fonctionnalites",
    "2. Modelisation de la base de donnees",
    "    2.1 MCD",
    "    2.2 MLD",
    "    2.3 MPD",
    "3. Stack technique",
    "    3.1 Frontend",
    "    3.2 Backend",
    "    3.3 Base de donnees",
    "    3.4 Outils et infrastructure",
    "4. Fonctionnalite IA",
    "    4.1 Description",
    "    4.2 Choix technique",
    "    4.3 Integration",
]
for item in toc_items:
    indent = 30 if item.startswith("    ") else 10
    s = ParagraphStyle("toc_tmp", parent=styles["TOCItem"], leftIndent=indent)
    if not item.startswith("    "):
        s.fontName = "Helvetica-Bold"
    story.append(Paragraph(item.strip(), s))
story.append(PageBreak())

# ============================================================
# 1. BRIEF PROJET
# ============================================================
story.extend(section_header("1", "Brief Projet"))

# 1.1 Presentation generale
story.append(Paragraph("1.1 Presentation generale", styles["H2"]))

story.append(Paragraph("<b>Nom du projet :</b> MultiDino", styles["Body"]))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>Description courte :</b> MultiDino est un jeu web multijoueur inspire du Dino Chrome "
    "(T-Rex Runner de Google). Jusqu'a 4 joueurs s'affrontent en ligne en temps reel, chacun "
    "sur sa propre piste, en evitant des obstacles generes par le serveur. Le dernier survivant "
    "remporte la partie.",
    styles["Body"]
))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>Probleme resolu :</b> Le jeu du dinosaure de Chrome est une experience solo sans enjeu. "
    "MultiDino transforme ce concept familier en une experience competitive multijoueur accessible "
    "depuis un navigateur, sans installation, pour jouer entre amis en quelques secondes grace a "
    "un simple code de room.",
    styles["Body"]
))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>Public cible :</b> Joueurs casual (15-30 ans) qui cherchent un jeu rapide et fun a lancer "
    "entre amis, sans telechargement ni configuration. Le format web et la simplicite des controles "
    "(sauter / se baisser) le rendent accessible a tous, meme aux non-gamers.",
    styles["Body"]
))

# Regles
story.append(Paragraph("Regles du jeu", styles["H3"]))
rules = [
    "<b>Joueurs :</b> 2 a 4 joueurs par partie",
    "<b>Objectif :</b> Survivre le plus longtemps possible en evitant les obstacles",
    "<b>Elimination :</b> Un joueur qui percute un obstacle est elimine et passe spectateur",
    "<b>Victoire :</b> Le dernier joueur en vie gagne la partie",
    "<b>Difficulte :</b> La vitesse et la frequence des obstacles augmentent pour tous",
]
for r in rules:
    story.append(Paragraph(r, styles["BulletItem"], bulletText="\u2022"))

# Parcours utilisateur
story.append(Paragraph("Parcours utilisateur", styles["H3"]))
steps = [
    "<b>Inscription / Connexion</b> : Le joueur cree un compte et personnalise son pseudo",
    "<b>Lobby</b> : Le joueur cree une room ou rejoint une room existante via un code",
    "<b>Attente</b> : L'hote lance la partie quand 2 a 4 joueurs sont prets",
    "<b>Partie</b> : L'ecran est divise en 4 pistes, chaque joueur voit toutes les pistes",
    "<b>Elimination</b> : Les joueurs elimines passent en mode spectateur",
    "<b>Fin de partie</b> : Le dernier survivant gagne, les resultats s'affichent",
    "<b>Stats</b> : Les stats sont enregistrees, leaderboard global consultable",
]
for i, s in enumerate(steps, 1):
    story.append(Paragraph(f"{i}. {s}", styles["BulletItem"]))

# Communication temps reel
story.append(Paragraph("Communication temps reel", styles["H3"]))
story.append(Paragraph(
    "Le serveur fait autorite sur l'etat du jeu : il genere les obstacles, gere la vitesse "
    "(identique pour tous), recoit les actions des clients (saut, baisse) et broadcast l'etat "
    "de chaque joueur a tous les clients via WebSocket.",
    styles["Body"]
))

story.append(PageBreak())

# 1.2 Arborescence
story.append(Paragraph("1.2 Arborescence", styles["H2"]))
story.append(Paragraph("Structure de navigation de l'application :", styles["Body"]))
story.append(Spacer(1, 6))

arbo_lines = [
    "Accueil (Landing page)",
    "|",
    "+-- Connexion",
    "+-- Inscription",
    "+-- Lobby",
    "|   +-- Creer une room",
    "|   +-- Rejoindre une room (code)",
    "+-- Room (salon d'attente)",
    "|   +-- Liste des joueurs (temps reel)",
    "|   +-- Chat",
    "|   +-- Lancer la partie (hote)",
    "|   +-- Quitter la room",
    "+-- Partie (jeu en cours)",
    "|   +-- Ecran splitte 4 pistes (Canvas)",
    "|   +-- Mode spectateur (apres elimination)",
    "|   +-- Ecran de resultats (fin de partie)",
    "|       +-- Classement + temps de survie",
    "|       +-- Analyse IA personnalisee",
    "|       +-- Rejouer / Retour au lobby",
    "+-- Leaderboard",
    "|   +-- Classement global par victoires",
    "+-- Profil",
    "|   +-- Statistiques personnelles",
    "|   +-- Modifier pseudo / avatar",
    "+-- Deconnexion",
]
for line in arbo_lines:
    story.append(Paragraph(line, styles["CodeBlock"]))

story.append(Spacer(1, 12))
story.append(Paragraph("Flux de navigation principal :", styles["BodyBold"]))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "Accueil -> Connexion -> Lobby -> Room -> Partie -> Resultats -> Room / Lobby",
    styles["CodeBlock"]
))

story.append(PageBreak())

# 1.3 Wireframes
story.append(Paragraph("1.3 Wireframes", styles["H2"]))
story.append(Paragraph(
    "Wireframes des ecrans principaux de l'application, concus pour etre implementes "
    "avec les composants Shadcn/UI (cards, inputs, badges, boutons, tables).",
    styles["Body"]
))
story.append(Spacer(1, 8))

wireframe_dir = os.path.join(BASE, "docs", "wireframes")

# Landing
story.append(Paragraph("Landing Page", styles["H3"]))
story.extend(add_image(
    os.path.join(wireframe_dir, "landing.png"), 460,
    "Page d'accueil : hero, CTA, section features (temps reel, simplicite, analyse IA)"
))
story.append(Spacer(1, 10))

# Partie
story.append(Paragraph("Ecran de jeu (partie en cours)", styles["H3"]))
story.extend(add_image(
    os.path.join(wireframe_dir, "partie-jeu.png"), 460,
    "4 pistes en grille 2x2 - barre de stats (survivants, chrono, vitesse) - joueur elimine grise"
))
story.append(Spacer(1, 10))

# Resultats IA
story.append(Paragraph("Ecran de resultats + Analyse IA", styles["H3"]))
story.extend(add_image(
    os.path.join(wireframe_dir, "resultat-ia.png"), 460,
    "Classement final, stats de performance, analyse personnalisee generee par Ollama"
))

story.append(Spacer(1, 10))
story.append(Paragraph(
    "<i>Wireframes supplementaires disponibles dans le depot GitHub "
    "(connexion, inscription, lobby, room d'attente, leaderboard, profil).</i>",
    styles["Body"]
))

story.append(PageBreak())

# 1.4 Liste des fonctionnalites
story.append(Paragraph("1.4 Liste des fonctionnalites", styles["H2"]))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "Fonctionnalites classees par priorite : "
    f"{priority_badge('Must have')} = MVP indispensable, "
    f"{priority_badge('Should have')} = important mais non bloquant, "
    f"{priority_badge('Nice to have')} = bonus.",
    styles["Body"]
))
story.append(Spacer(1, 8))

features = [
    ("Must have", "Inscription", "Creer un compte (email, mdp, pseudo)", "Tous"),
    ("Must have", "Connexion / Deconnexion", "Auth par email + mdp (JWT)", "Tous"),
    ("Must have", "Creation de room", "Creer une room, obtenir un code", "Hote"),
    ("Must have", "Rejoindre une room", "Rejoindre via code", "Joueur"),
    ("Must have", "Lobby d'attente", "Affichage joueurs en temps reel", "Tous"),
    ("Must have", "Lancement de partie", "L'hote lance quand 2-4 joueurs prets", "Hote"),
    ("Must have", "Gameplay (saut / baisse)", "Controle du dinosaure", "Joueur"),
    ("Must have", "Obstacles cote serveur", "Generation identique pour tous", "Serveur"),
    ("Must have", "Synchronisation temps reel", "WebSocket via Socket.io", "Tous"),
    ("Must have", "Ecran splitte 4 pistes", "Affichage simultane de toutes les pistes", "Tous"),
    ("Must have", "Detection de collision", "Le serveur detecte et elimine", "Serveur"),
    ("Must have", "Elimination / spectateur", "Joueur elimine regarde les survivants", "Joueur"),
    ("Must have", "Fin de partie", "Dernier survivant gagne, classement", "Tous"),
    ("Must have", "Difficulte progressive", "Vitesse et frequence augmentent", "Serveur"),
    ("Should have", "Profil joueur", "Modifier pseudo et avatar", "Joueur"),
    ("Should have", "Leaderboard global", "Classement par victoires", "Tous"),
    ("Should have", "Statistiques personnelles", "Parties, victoires, winrate, meilleur temps", "Joueur"),
    ("Should have", "Ecran de resultats", "Classement, temps de survie par joueur", "Tous"),
    ("Should have", "Rejouer", "Relancer depuis la meme room", "Tous"),
    ("Should have", "Chat dans la room", "Messages texte dans le lobby", "Tous"),
    ("Nice to have", "Personnalisation du dino", "Choix de skin / couleur", "Joueur"),
    ("Nice to have", "Animations / effets", "Particules, transitions", "Tous"),
    ("Nice to have", "Sons et musique", "Effets sonores, musique de fond", "Tous"),
    ("Nice to have", "Analyse IA", "Bilan de performance par Ollama", "Tous"),
    ("Nice to have", "Mode invite", "Jouer sans compte", "Visiteur"),
    ("Nice to have", "Responsive mobile", "Controles tactiles", "Mobile"),
]

feat_data = [[
    Paragraph(priority_badge(f[0]), styles["TableCell"]),
    Paragraph(f"<b>{f[1]}</b>", styles["TableCell"]),
    Paragraph(f[2], styles["TableCell"]),
    Paragraph(f[3], styles["TableCell"]),
] for f in features]

feat_header = [
    Paragraph("Priorite", styles["TableHeader"]),
    Paragraph("Fonctionnalite", styles["TableHeader"]),
    Paragraph("Description", styles["TableHeader"]),
    Paragraph("Role", styles["TableHeader"]),
]

feat_table = Table([feat_header] + feat_data, colWidths=[75, 120, 210, 55], repeatRows=1)
feat_table.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
    ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
    ("BACKGROUND", (0, 1), (-1, -1), WHITE),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT_BG]),
    ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 5),
    ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ("TOPPADDING", (0, 1), (-1, -1), 4),
    ("BOTTOMPADDING", (0, 1), (-1, -1), 4),
    ("TOPPADDING", (0, 0), (-1, 0), 6),
    ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
]))
story.append(feat_table)

story.append(PageBreak())

# ============================================================
# 2. MODELISATION BDD
# ============================================================
story.extend(section_header("2", "Modelisation de la base de donnees"))

# 2.1 MCD
story.append(Paragraph("2.1 MCD - Modele Conceptuel de Donnees", styles["H2"]))
story.append(Paragraph(
    "Representation des entites et de leurs associations avec cardinalites.",
    styles["Body"]
))
story.extend(add_image(
    os.path.join(BASE, "docs", "mcd.png"), 460,
    "MCD - Entites : Utilisateur, Room, Partie, Participation, Message, Room_Joueur"
))

story.append(PageBreak())

# 2.2 MLD
story.append(Paragraph("2.2 MLD - Modele Logique de Donnees", styles["H2"]))
story.append(Paragraph("Regles de passage MCD vers MLD :", styles["BodyBold"]))
mld_rules = [
    "Chaque entite devient une table avec sa cle primaire",
    "Association (1,1) : la cle etrangere est placee du cote (1,1)",
    "Association (n,n) : une table associative est creee",
]
for r in mld_rules:
    story.append(Paragraph(r, styles["BulletItem"], bulletText="\u2022"))

story.append(Spacer(1, 8))
story.append(Paragraph("Schema MLD :", styles["BodyBold"]))
story.append(Spacer(1, 4))

mld_tables = [
    ("utilisateur", "id, email, mot_de_passe, pseudo, avatar_url, date_creation, date_modification"),
    ("room", "id, code, statut, nb_joueurs_max, date_creation, <b>#hote_id</b>"),
    ("partie", "id, date_debut, date_fin, vitesse_finale, <b>#room_id</b>, <b>#gagnant_id</b>"),
    ("participation", "<b>#utilisateur_id</b>, <b>#partie_id</b>, temps_survie, classement, est_gagnant"),
    ("room_joueur", "<b>#utilisateur_id</b>, <b>#room_id</b>, date_join"),
    ("message", "id, contenu, date_envoi, <b>#utilisateur_id</b>, <b>#room_id</b>"),
]

mld_data = [[
    Paragraph(f"<b>{t[0]}</b>", styles["TableCell"]),
    Paragraph(t[1], styles["TableCell"]),
] for t in mld_tables]

mld_table = Table(
    [[Paragraph("Table", styles["TableHeader"]), Paragraph("Colonnes (# = FK)", styles["TableHeader"])]] + mld_data,
    colWidths=[110, 350]
)
mld_table.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
    ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
    ("BACKGROUND", (0, 1), (-1, -1), WHITE),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT_BG]),
    ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ("TOPPADDING", (0, 0), (-1, -1), 6),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
]))
story.append(mld_table)

story.append(Spacer(1, 10))
story.append(Paragraph("Notes :", styles["BodyBold"]))
notes = [
    "<b>room.hote_id</b> : FK vers utilisateur - relation CREER (0,n)-(1,1)",
    "<b>partie.room_id</b> : FK vers room - relation LANCER (0,n)-(1,1)",
    "<b>partie.gagnant_id</b> : FK nullable vers utilisateur",
    "<b>participation</b> : table associative PARTICIPER (n,n) - cle composite",
    "<b>room_joueur</b> : table associative REJOINDRE (n,n) - cle composite",
    "<b>message</b> : FK utilisateur + room - relation ENVOYER (1,1)-(0,n)",
]
for n in notes:
    story.append(Paragraph(n, styles["BulletItem"], bulletText="\u2022"))

story.append(PageBreak())

# 2.3 MPD
story.append(Paragraph("2.3 MPD - Modele Physique de Donnees", styles["H2"]))
story.append(Paragraph("SGBD : <b>MySQL</b> - Script SQL executable :", styles["Body"]))
story.append(Spacer(1, 6))

sql_blocks = [
    ("Table : utilisateur", [
        "CREATE TABLE utilisateur (",
        "  id INT AUTO_INCREMENT PRIMARY KEY,",
        "  email VARCHAR(255) NOT NULL UNIQUE,",
        "  mot_de_passe VARCHAR(255) NOT NULL,",
        "  pseudo VARCHAR(50) NOT NULL UNIQUE,",
        "  avatar_url VARCHAR(500) DEFAULT NULL,",
        "  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,",
        "  date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP",
        "    ON UPDATE CURRENT_TIMESTAMP",
        ") ENGINE=InnoDB;",
    ]),
    ("Table : room", [
        "CREATE TABLE room (",
        "  id INT AUTO_INCREMENT PRIMARY KEY,",
        "  code VARCHAR(8) NOT NULL UNIQUE,",
        "  statut ENUM('en_attente','en_cours','terminee')",
        "    NOT NULL DEFAULT 'en_attente',",
        "  nb_joueurs_max TINYINT NOT NULL DEFAULT 4,",
        "  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,",
        "  hote_id INT NOT NULL,",
        "  CONSTRAINT fk_room_hote",
        "    FOREIGN KEY (hote_id) REFERENCES utilisateur(id)",
        ") ENGINE=InnoDB;",
    ]),
    ("Table : room_joueur", [
        "CREATE TABLE room_joueur (",
        "  utilisateur_id INT NOT NULL,",
        "  room_id INT NOT NULL,",
        "  date_join DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,",
        "  PRIMARY KEY (utilisateur_id, room_id),",
        "  CONSTRAINT fk_rj_utilisateur",
        "    FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),",
        "  CONSTRAINT fk_rj_room",
        "    FOREIGN KEY (room_id) REFERENCES room(id)",
        ") ENGINE=InnoDB;",
    ]),
    ("Table : partie", [
        "CREATE TABLE partie (",
        "  id INT AUTO_INCREMENT PRIMARY KEY,",
        "  date_debut DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,",
        "  date_fin DATETIME DEFAULT NULL,",
        "  vitesse_finale DECIMAL(5,2) DEFAULT NULL,",
        "  room_id INT NOT NULL,",
        "  gagnant_id INT DEFAULT NULL,",
        "  CONSTRAINT fk_partie_room",
        "    FOREIGN KEY (room_id) REFERENCES room(id),",
        "  CONSTRAINT fk_partie_gagnant",
        "    FOREIGN KEY (gagnant_id) REFERENCES utilisateur(id)",
        ") ENGINE=InnoDB;",
    ]),
    ("Table : participation", [
        "CREATE TABLE participation (",
        "  utilisateur_id INT NOT NULL,",
        "  partie_id INT NOT NULL,",
        "  temps_survie INT NOT NULL DEFAULT 0",
        "    COMMENT 'en millisecondes',",
        "  classement TINYINT NOT NULL,",
        "  est_gagnant TINYINT(1) NOT NULL DEFAULT 0,",
        "  PRIMARY KEY (utilisateur_id, partie_id),",
        "  CONSTRAINT fk_participation_utilisateur",
        "    FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),",
        "  CONSTRAINT fk_participation_partie",
        "    FOREIGN KEY (partie_id) REFERENCES partie(id)",
        ") ENGINE=InnoDB;",
    ]),
    ("Table : message", [
        "CREATE TABLE message (",
        "  id INT AUTO_INCREMENT PRIMARY KEY,",
        "  contenu VARCHAR(500) NOT NULL,",
        "  date_envoi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,",
        "  utilisateur_id INT NOT NULL,",
        "  room_id INT NOT NULL,",
        "  CONSTRAINT fk_message_utilisateur",
        "    FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id),",
        "  CONSTRAINT fk_message_room",
        "    FOREIGN KEY (room_id) REFERENCES room(id)",
        ") ENGINE=InnoDB;",
    ]),
    ("Index", [
        "CREATE INDEX idx_participation_gagnant",
        "  ON participation(est_gagnant);",
        "CREATE INDEX idx_room_code ON room(code);",
        "CREATE INDEX idx_participation_utilisateur",
        "  ON participation(utilisateur_id);",
        "CREATE INDEX idx_partie_room ON partie(room_id);",
        "CREATE INDEX idx_message_room",
        "  ON message(room_id, date_envoi);",
    ]),
]

for title, lines in sql_blocks:
    story.append(Paragraph(title, styles["H3"]))
    for line in lines:
        story.append(Paragraph(line, styles["SQL"]))
    story.append(Spacer(1, 6))

story.append(PageBreak())

# Requetes utiles
story.append(Paragraph("Requetes utiles", styles["H3"]))
story.append(Paragraph("<b>Leaderboard global (top 10 par victoires) :</b>", styles["Body"]))
story.append(Spacer(1, 4))
lb_sql = [
    "SELECT u.pseudo, u.avatar_url,",
    "  COUNT(p.partie_id) AS victoires",
    "FROM utilisateur u",
    "JOIN participation p ON u.id = p.utilisateur_id",
    "WHERE p.est_gagnant = 1",
    "GROUP BY u.id",
    "ORDER BY victoires DESC LIMIT 10;",
]
for l in lb_sql:
    story.append(Paragraph(l, styles["SQL"]))

story.append(Spacer(1, 10))
story.append(Paragraph("<b>Statistiques d'un joueur :</b>", styles["Body"]))
story.append(Spacer(1, 4))
stat_sql = [
    "SELECT u.pseudo,",
    "  COUNT(p.partie_id) AS parties_jouees,",
    "  SUM(p.est_gagnant) AS victoires,",
    "  ROUND(SUM(p.est_gagnant)/COUNT(p.partie_id)*100, 1)",
    "    AS winrate,",
    "  MAX(p.temps_survie) AS meilleur_temps_survie",
    "FROM utilisateur u",
    "JOIN participation p ON u.id = p.utilisateur_id",
    "WHERE u.id = ?",
    "GROUP BY u.id;",
]
for l in stat_sql:
    story.append(Paragraph(l, styles["SQL"]))

story.append(PageBreak())

# ============================================================
# 3. STACK TECHNIQUE
# ============================================================
story.extend(section_header("3", "Stack technique"))

# 3.1 Frontend
story.append(Paragraph("3.1 Frontend", styles["H2"]))
story.append(make_table(
    ["Element", "Choix", "Justification"],
    [
        ["Framework", "React", "Structuration en composants reutilisables (lobby, profil, leaderboard)"],
        ["Rendu jeu", "HTML Canvas", "Rendu 2D performant adapte aux sprites, animations et obstacles"],
        ["Temps reel", "Socket.io-client", "Integration facile dans React pour la communication bidirectionnelle"],
        ["Routage", "React Router", "Navigation SPA entre les differentes vues de l'application"],
    ],
    col_widths=[80, 110, 270]
))

# 3.2 Backend
story.append(Paragraph("3.2 Backend", styles["H2"]))
story.append(make_table(
    ["Element", "Choix", "Justification"],
    [
        ["Runtime", "Node.js + Express", "Leger, adapte a une API REST simple et performant en I/O async"],
        ["Temps reel", "Socket.io", "Communication bidirectionnelle avec reconnexion automatique"],
        ["Auth", "JWT (jsonwebtoken)", "Authentification stateless adaptee aux WebSockets"],
        ["Securite", "bcrypt", "Hashage securise des mots de passe"],
        ["BDD driver", "mysql2", "Driver MySQL performant avec support des promesses"],
    ],
    col_widths=[80, 120, 260]
))

# 3.3 Base de donnees
story.append(Paragraph("3.3 Base de donnees", styles["H2"]))
story.append(make_table(
    ["Element", "Choix", "Justification"],
    [
        ["SGBD", "MySQL", "Donnees relationnelles bien structurees, robuste, ecosysteme Node.js"],
        ["Hebergement", "Railway MySQL", "Meme plateforme que le backend, latence reduite, config simplifiee"],
    ],
    col_widths=[90, 120, 250]
))

# 3.4 Outils et infrastructure
story.append(Paragraph("3.4 Outils et infrastructure", styles["H2"]))
story.append(make_table(
    ["Element", "Choix", "Justification"],
    [
        ["Versioning", "Git + GitHub", "Suivi de version distribue, collaboration via PR, visibilite du projet"],
        ["Deploy frontend", "Vercel", "Auto-deploy a chaque push, optimise React (build + CDN), plan gratuit"],
        ["Deploy backend", "Railway", "Hebergement Node.js avec support WebSocket, deploy depuis GitHub"],
        ["Gestion projet", "Notion", "Organisation des taches, documentation partagee, suivi d'avancement"],
    ],
    col_widths=[90, 100, 270]
))

story.append(Spacer(1, 14))
story.append(Paragraph("Architecture generale", styles["H3"]))
story.append(Spacer(1, 6))
archi_lines = [
    "+----------------+    WebSocket (Socket.io)    +----------------+",
    "|                | <-------------------------> |                |",
    "|    Client      |                             |    Serveur     |",
    "|    React       |    REST API (HTTP)          |    Express     |",
    "|    + Canvas    | <-------------------------> |    + Socket.io |",
    "|                |                             |                |",
    "+----------------+                             +-------+--------+",
    "                                                       |",
    "                                                       | mysql2",
    "                                                       v",
    "                                               +----------------+",
    "                                               |     MySQL      |",
    "                                               +----------------+",
]
for line in archi_lines:
    story.append(Paragraph(line, styles["CodeBlock"]))

story.append(Spacer(1, 10))
story.append(Paragraph("Resume", styles["H3"]))
story.append(make_table(
    ["Couche", "Choix"],
    [
        ["Frontend", "React + Canvas + Socket.io-client"],
        ["Backend", "Express + Socket.io + JWT"],
        ["Base de donnees", "MySQL"],
        ["Communication", "REST (CRUD) + WebSocket (jeu temps reel)"],
        ["Hebergement", "Vercel (front) + Railway (back + BDD)"],
        ["Versioning", "Git + GitHub"],
        ["Gestion de projet", "Notion"],
    ],
    col_widths=[130, 330]
))

story.append(PageBreak())

# ============================================================
# 4. FONCTIONNALITE IA
# ============================================================
story.extend(section_header("4", "Fonctionnalite IA"))

story.append(Paragraph("4.1 Description de la fonctionnalite", styles["H2"]))
story.append(Paragraph("<b>Analyse personnalisee des performances par IA</b>", styles["Body"]))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "A la fin de chaque partie, le joueur recoit une analyse detaillee et personnalisee de sa "
    "performance, generee par un modele de langage (LLM). Plutot qu'un simple tableau de chiffres, "
    "l'IA produit un compte-rendu en langage naturel qui aide le joueur a comprendre ses forces, "
    "ses faiblesses et ses axes d'amelioration.",
    styles["Body"]
))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>Probleme resolu :</b> Les statistiques brutes (temps de survie, classement) sont peu "
    "parlantes pour un joueur casual. L'analyse IA transforme des donnees techniques en un "
    "retour concret et engageant.",
    styles["Body"]
))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>Moment dans l'UX :</b> Sur l'ecran de resultats, apres la fin de la partie. "
    "Chaque joueur voit son analyse personnelle sous le classement.",
    styles["Body"]
))

story.append(Paragraph("Donnees collectees pendant la partie", styles["H3"]))
story.append(make_table(
    ["Donnee", "Description"],
    [
        ["Temps de survie", "Duree totale avant elimination (en ms)"],
        ["Obstacles rencontres", "Total d'obstacles apparus sur la piste"],
        ["Esquives reussies", "Obstacles evites avec succes"],
        ["Sauts totaux", "Nombre total de sauts effectues"],
        ["Sauts utiles", "Sauts ayant permis d'eviter un obstacle"],
        ["Sauts inutiles", "Sauts sans obstacle proche"],
        ["Temps de reaction moyen", "Delai moyen apparition obstacle / action joueur"],
        ["Meilleur temps de reaction", "Reaction la plus rapide"],
        ["Pire temps de reaction", "Reaction la plus lente (souvent fatale)"],
        ["Classement final", "Position 1er a 4e"],
        ["Comparaison", "Donnees des autres joueurs pour contexte"],
    ],
    col_widths=[160, 300]
))

story.append(PageBreak())

story.append(Paragraph("4.2 Choix technique", styles["H2"]))
story.append(Paragraph(
    "Modele : <b>Ollama</b> avec un modele leger (Mistral 7B ou Llama 3 8B), "
    "execute localement sur le serveur backend.",
    styles["Body"]
))
story.append(Spacer(1, 6))

story.append(make_table(
    ["Avantage", "Detail"],
    [
        ["Gratuit", "Pas de cout par requete (contrairement aux API cloud)"],
        ["Local", "Les donnees des joueurs restent sur le serveur"],
        ["Simple a integrer", "API REST locale (localhost:11434/api/generate)"],
        ["Modeles interchangeables", "Possibilite de tester differents modeles sans changer le code"],
    ],
    col_widths=[140, 320]
))

story.append(Paragraph("4.3 Integration dans l'architecture", styles["H2"]))
story.append(Spacer(1, 6))

flow_lines = [
    "Fin de partie",
    "     |",
    "     v",
    "Serveur Express -- collecte les stats",
    "     |",
    "     v",
    "Construction du prompt (stats -> texte structure)",
    "     |",
    "     v",
    "Appel API Ollama (POST localhost:11434/api/generate)",
    "     |",
    "     v",
    "Reponse IA (analyse en langage naturel)",
    "     |",
    "     v",
    "Envoi au client via WebSocket -> Affichage resultats",
]
for line in flow_lines:
    story.append(Paragraph(line, styles["CodeBlock"]))

story.append(Spacer(1, 12))
story.append(Paragraph("Exemple de prompt envoye a Ollama", styles["H3"]))
prompt_lines = [
    'Tu es un commentateur sportif specialise dans MultiDino.',
    'Analyse la performance du joueur en 4-5 phrases.',
    'Sois fun et encourageant.',
    '',
    'Donnees du joueur :',
    '- Pseudo : DinoKing',
    '- Classement : 2e sur 4',
    '- Temps de survie : 47.3 secondes',
    '- Esquives reussies : 37/38 (97.4%)',
    '- Sauts totaux : 52 (utiles : 37, inutiles : 15)',
    '- Temps de reaction moyen : 320 ms',
    '- Meilleur : 180 ms / Pire : 890 ms (fatal)',
    '',
    'Contexte :',
    '- Le gagnant a survecu 51.1 secondes',
    '- Reaction moyenne des autres : 350 ms',
]
for line in prompt_lines:
    story.append(Paragraph(line, styles["SQL"]))

story.append(Spacer(1, 10))
story.append(Paragraph("Exemple de reponse generee", styles["H3"]))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<i>DinoKing, belle performance ! Avec 97.4% d'esquives reussies et un temps de reaction "
    "moyen de 320 ms (mieux que la moyenne de la partie), tu etais clairement dans le coup. "
    "Par contre, 15 sauts dans le vide, ca fait beaucoup de cardio pour rien ! Ton point "
    "faible : ce dernier obstacle avec 890 ms de reaction - un moment d'inattention qui t'a "
    "coute la victoire. Tu n'etais qu'a 4 secondes du gagnant, la prochaine est pour toi !</i>",
    styles["Body"]
))

# ============================================================
# BUILD
# ============================================================
doc.build(story, onFirstPage=on_cover, onLaterPages=on_page)
print(f"PDF genere : {OUT}")
