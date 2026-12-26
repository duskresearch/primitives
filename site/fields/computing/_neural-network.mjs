// A real network, trained once and then frozen. It practiced on 30,000 digits drawn by a program that bent, tilted, stretched and thinned them,
// by gradient descent on the twelve sums of 80 discs and the ten sums of twelve. On 10,000 fresh digits it got 9,955 right.
// Each string is one neuron: 80 weights, one letter a disc, row by row. n is 0, o to z pull toward yes (1 to 12), m down to a pull toward no.
const SPUN = [
  "nlnrromnnnqqtsnmpuqnmnonquonmnqnnopnprpnnnnnnqnnnnqnmnonnqsomqpnntzustrpotsrpqqo",
  "pqopnmmnoqqqnnnnnnnmpttqnnnmnwztnmnlnonpnooooomnoqqsqnnnnnnnnnmnnmnnnnmnnnnnnnnn",
  "nnnnononmnnnoopnnnppnnnnnqttnnnnnuzxooonnsyunopnmorqpnonnnnnnnnnnnnnnnnnnnnnnonn",
  "noqqoopnnottsooopppoolnnqqnpomnnnonmnponiijnqpnnhberronmmkimopnmnnnoonnnnnoonnnn",
  "nnnnnnnnonqponlnnnronnlnnlnqnomnnnmqnnnnnnlignnnnnqjfnonnsvsloqnpxzyvsurqutvvqrq",
  "nkinpnnnnhloqnknnjnzwnjnnlnzwnlnnnnzwnnnnpoqpnnooutornnononrsnoonnnqronnnnnnqnnn",
  "nominonnmmkfjnmnnmnnjnnnmmnqpomnnnsyytnntvyzyroouytoonopoqnmnnnnnonmnspnnnminppn",
  "mlnooonnmnnnnnomnqtnlmnntzzsnnnntyxonponquvnmponortnpponnmnnoponmlnnnpnnnnlmnnnn",
  "onpztnlmnnqwwrnnnonmqxtqonjknszsnijmnpnnmjnrpnkknnormllmnnopnnnnnoqsonnnnnopnmmn",
  "nnoopnnnnnnrppnnnnoppnnnnnnnnnnnnsndfmoooqmgflnnnquwqonnnqwzqomnooqxvonnnnnstoon",
  "tzqllpwsrstonrtvnnnnnqoomkpqsrmnnknrtoknonoopponnnnnonqrnpnnnnppnpnnnnnnnnononnn",
  "nonnnnnnnnonnnnnnonnponnnooponnnnstqponnosqpnrronpnjnxztnommntupnpqnnnnnnnpnnmmn",
];
/** The threshold of each of the twelve, in the same units as its weights. */
export const NEED = [59.6, 21.1, 41.1, 22.8, 32.4, 45.2, 48.2, 30.2, 36.9, 40.1, 31.1, 29.3];
/** SEES[k][i]: what disc i counts for in neuron k, -13 to 12. */
export const SEES = SPUN.map((s) => [...s].map((c) => c.charCodeAt(0) - 110));
/** ADDS[d][k]: what neuron k counts for in the total of digit d, and what each total starts from. */
export const ADDS = [
  [0, 2, -0.2, -3.8, 0, 0, -4.3, 1.5, 0, 3.2, -4.5, 0],
  [-1.7, -2.7, -0.1, 2.4, 0, 3.2, -0.1, -3.1, -0.1, 0.6, -3.4, -3.3],
  [2.9, 3.3, -2.1, 0, 1.7, -1.6, 0, -2.6, 0.6, 1.6, -0.6, -7.4],
  [0, -0.8, -2.5, 0.7, 3, 0, -1.5, -7, 0.4, -1.3, 1.9, 3.2],
  [-3.3, 0.3, 0.9, -1.2, -7.4, 1, 3.5, 1.9, -5.4, -0.3, 1.1, 0.9],
  [0.2, -4.7, 0.3, 3.3, 0.8, -2, -2.3, 1.8, -3.6, 0, 2.3, 0.1],
  [1.2, -7.5, 1.3, -5.1, 2.1, 1.1, 1.8, 0.1, -2.3, -0.1, -0.4, 0.9],
  [-2.3, 2.5, -0.7, 1.9, -5, -1.6, 0, -4.6, 2, 0, 3.5, -3.9],
  [0.8, 0.3, 0.7, -5.4, 1.1, 0, 0.4, 0.3, 0.8, -3.1, 1.1, 0],
  [0, 2.3, 0.5, 3, -5.4, -1.6, -0.7, 2.9, 0, -1.7, -2.8, 0],
];
export const START = [-0.5, 3.8, -0.3, -0.5, 0.9, 0, -0.3, 1.1, -1.5, -0.9];

const art = (s) => [...s.replace(/\s/g, "")].map((c) => (c === "#" ? 1 : 0));
/** Two digits, 8 discs wide and 10 deep. */
export const INK = {
  7: art("........ .######. .....##. .....#.. ....##.. ....#... ...##... ...#.... ...#.... ........"),
  3: art("........ ..####.. .....##. .....##. ...###.. .....##. ......#. .#...##. ..####.. ........"),
};
