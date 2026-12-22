// Robot de l'accueil (components/Robot.tsx) : en marche (deux images : bras et antenne), puis cassé.
// Ses images se superposent : même nombre de lignes, et le statut (-> OK, -> ERR) dans la même colonne.

const art = (strings: TemplateStringsArray) => String.raw(strings).slice(1);

export const ROBOT = [
  art`
     o
  .--|--.
  | 0 0 |  -> OK
  |  -  |
  '--+--'
 /|=====|\
  |_____|
  _|   |_`,
  art`
     *
  .--|--.
  | 0 0 |  -> OK
  |  -  |
  '--+--'
 \|=====|/
  |_____|
  _|   |_`,
  art`
    o   ~
  .--\--.  ~
  | x x |  -> ERR
  |  ~  |
  '--+--'
 /|=====| *
  |_____|
  _|   |_  \_`,
];

// Logo E3 de la fiche neofetch (components/Neofetch.tsx) : figlet, police Standard.
export const E3 = art`
  _____ _____
 | ____|___ /
 |  _|   |_ \
 | |___ ___) |
 |_____|____/`;
