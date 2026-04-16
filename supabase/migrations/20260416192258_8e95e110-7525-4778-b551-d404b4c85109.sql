
-- Resetar fases dos dois cenários e popular com o conteúdo gamificado completo
DELETE FROM fases WHERE cenario_id IN (SELECT id FROM cenarios WHERE slug IN ('au-marche','chez-le-medecin'));

-- =========================================
-- AU MARCHÉ
-- =========================================
INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 1, 'dialogo', '{
  "personagem": "Vendeur",
  "avatar": "🧑‍🌾",
  "falas": [
    { "autor": "Vendeur", "texto": "Bonjour! Qu''est-ce que vous voulez aujourd''hui?" },
    { "autor": "Você", "opcoes": ["Je voudrais des pommes, s''il vous plaît.", "Je veux du pain.", "Combien coûte ça?"], "correta": 0, "feedback_certo": "Parfait! Très poli!", "feedback_errado": "Essa resposta não combina com a situação. Tente de novo!" },
    { "autor": "Vendeur", "texto": "Bien sûr! Combien de kilos?" },
    { "autor": "Você", "opcoes": ["Deux kilos, s''il vous plaît.", "Je ne sais pas.", "Au revoir!"], "correta": 0, "feedback_certo": "Très bien! Vous parlez très bien français!", "feedback_errado": "Cuidado! Preste atenção no contexto da conversa." }
  ]
}'::jsonb FROM cenarios WHERE slug = 'au-marche';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 2, 'multipla_escolha', '{
  "questoes": [
    { "enunciado": "Como se diz ''maçã'' em francês?", "alternativas": ["la pomme", "la poire", "le raisin", "la cerise"], "correta": 0 },
    { "enunciado": "Qual expressão usamos para perguntar o preço?", "alternativas": ["Combien coûte ça?", "Où est le marché?", "Je voudrais du lait.", "Merci beaucoup!"], "correta": 0 },
    { "enunciado": "Como se diz ''dois quilos''?", "alternativas": ["deux kilos", "trois kilos", "un kilo", "cinq kilos"], "correta": 0 }
  ]
}'::jsonb FROM cenarios WHERE slug = 'au-marche';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 3, 'lacuna', '{
  "frases": [
    { "texto": "Je voudrais des [tomates], s''il vous plaît.", "resposta": "tomates" },
    { "texto": "Combien [coûte] ce fromage?", "resposta": "coûte" },
    { "texto": "Donnez-moi [trois] oranges, merci.", "resposta": "trois" }
  ]
}'::jsonb FROM cenarios WHERE slug = 'au-marche';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 4, 'desafio_final', '{
  "descricao": "Monte a frase correta para comprar 1 quilo de bananas educadamente.",
  "palavras": ["voudrais", "Je", "bananes", "de", "kilo", "s''il", "vous", "plaît", "un"],
  "resposta_correta": ["Je", "voudrais", "un", "kilo", "de", "bananes", "s''il", "vous", "plaît"],
  "dica": "Lembre-se: em francês, a ordem é sujeito + verbo + quantidade + produto."
}'::jsonb FROM cenarios WHERE slug = 'au-marche';

-- =========================================
-- CHEZ LE MÉDECIN
-- =========================================
INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 1, 'dialogo', '{
  "personagem": "Médecin",
  "avatar": "👨‍⚕️",
  "falas": [
    { "autor": "Médecin", "texto": "Bonjour! Qu''est-ce qui ne va pas?" },
    { "autor": "Você", "opcoes": ["J''ai mal à la tête et j''ai de la fièvre.", "Je voudrais un café.", "Où est la pharmacie?"], "correta": 0, "feedback_certo": "Très bien! Você descreveu seus sintomas corretamente!", "feedback_errado": "Essa resposta não é adequada para uma consulta médica." },
    { "autor": "Médecin", "texto": "Depuis combien de temps?" },
    { "autor": "Você", "opcoes": ["Depuis deux jours.", "Je ne sais pas cuisiner.", "Il fait beau aujourd''hui."], "correta": 0, "feedback_certo": "Parfait! Vous expliquez très bien!", "feedback_errado": "Atenção ao contexto! O médico perguntou há quanto tempo você está assim." }
  ]
}'::jsonb FROM cenarios WHERE slug = 'chez-le-medecin';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 2, 'multipla_escolha', '{
  "questoes": [
    { "enunciado": "Como se diz ''Estou com dor de cabeça'' em francês?", "alternativas": ["J''ai mal à la tête", "J''ai mal au ventre", "J''ai de la fièvre", "Je suis fatigué"], "correta": 0 },
    { "enunciado": "Qual palavra significa ''febre'' em francês?", "alternativas": ["la fièvre", "la toux", "le rhume", "la grippe"], "correta": 0 },
    { "enunciado": "Como perguntar ''Onde dói?'' em francês?", "alternativas": ["Où avez-vous mal?", "Comment allez-vous?", "Depuis quand?", "Quelle est votre température?"], "correta": 0 }
  ]
}'::jsonb FROM cenarios WHERE slug = 'chez-le-medecin';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 3, 'lacuna', '{
  "frases": [
    { "texto": "J''ai [mal] à la gorge depuis hier.", "resposta": "mal" },
    { "texto": "Le médecin m''a prescrit des [médicaments].", "resposta": "médicaments" },
    { "texto": "Je dois prendre ce comprimé [deux] fois par jour.", "resposta": "deux" }
  ]
}'::jsonb FROM cenarios WHERE slug = 'chez-le-medecin';

INSERT INTO fases (cenario_id, ordem, tipo, conteudo)
SELECT id, 4, 'desafio_final', '{
  "descricao": "Monte a frase para dizer ao médico que está com dor de barriga há três dias.",
  "palavras": ["mal", "J''ai", "ventre", "au", "depuis", "jours", "trois"],
  "resposta_correta": ["J''ai", "mal", "au", "ventre", "depuis", "trois", "jours"],
  "dica": "Lembre-se da estrutura: sujeito + avoir mal + parte do corpo + desde quando."
}'::jsonb FROM cenarios WHERE slug = 'chez-le-medecin';
