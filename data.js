export const GROUP_SIZE = 5;
export const GROUPS = ["base", "plus"];
const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const ORCHARDS = [
  {
    id: 'apple', fruitKey: 'apple', fruitZh: '苹果', fruitEn: { one: 'apple', many: 'apples' },
    hostKey: 'rabbit', hostZh: '小兔', hostEn: 'Bunny',
    mode: 'listen', titleZh: '听一听，装一装', titleEn: 'Listen & Fill',
    badgeZh: '小兔的苹果徽章', badgeEn: "Bunny's Apple Badge",
    base: seq(1, 5).map((target) => ({ target })),
    plus: seq(6, 10).map((target) => ({ target })),
  },
  {
    id: 'strawberry', fruitKey: 'strawberry', fruitZh: '草莓', fruitEn: { one: 'strawberry', many: 'strawberries' },
    hostKey: 'bear', hostZh: '小熊', hostEn: 'Bear',
    mode: 'numeral', titleZh: '看数字，装一装', titleEn: 'Number & Fill',
    badgeZh: '小熊的草莓徽章', badgeEn: "Bear's Strawberry Badge",
    base: seq(1, 5).map((target) => ({ target })),
    plus: seq(6, 10).map((target) => ({ target })),
  },
  {
    id: 'orange', fruitKey: 'orange', fruitZh: '橘子', fruitEn: { one: 'orange', many: 'oranges' },
    hostKey: 'fox', hostZh: '小狐狸', hostEn: 'Fox',
    mode: 'dots', titleZh: '看圆点，装一装', titleEn: 'Dots & Fill',
    badgeZh: '小狐狸的橘子徽章', badgeEn: "Fox's Orange Badge",
    base: [3, 5, 6, 8, 10].map((target) => ({ target })),
    plus: [4, 7, 8, 9, 10].map((target) => ({ target })),
  },
  {
    id: 'pear', fruitKey: 'pear', fruitZh: '梨', fruitEn: { one: 'pear', many: 'pears' },
    hostKey: 'deer', hostZh: '小鹿', hostEn: 'Deer',
    mode: 'compare', titleZh: '比一比，哪篮多', titleEn: 'Which Basket Has More?',
    badgeZh: '小鹿的梨子徽章', badgeEn: "Deer's Pear Badge",
    base: [[2, 3], [4, 2], [5, 7], [6, 5], [8, 7]].map(([left, right]) => ({ left, right })),
    plus: [[3, 5], [6, 8], [9, 8], [7, 4], [10, 9]].map(([left, right]) => ({ left, right })),
  },
  {
    id: 'grape', fruitKey: 'grape', fruitZh: '葡萄', fruitEn: { one: 'grape', many: 'grapes' },
    hostKey: 'monkey', hostZh: '小猴', hostEn: 'Monkey',
    mode: 'fill', titleZh: '补满果篮', titleEn: 'Fill the Basket',
    badgeZh: '小猴的葡萄徽章', badgeEn: "Monkey's Grape Badge",
    base: [0, 1, 2, 3, 4].map((start) => ({ target: 5, start })),
    plus: [4, 5, 6, 7, 8].map((start) => ({ target: 10, start })),
  },
  {
    id: 'peach', fruitKey: 'peach', fruitZh: '桃子', fruitEn: { one: 'peach', many: 'peaches' },
    hostKey: 'elephant', hostZh: '小象', hostEn: 'Elephant',
    mode: 'share', titleZh: '一人一个，一样多', titleEn: 'Share It Fairly',
    badgeZh: '小象的桃子徽章', badgeEn: "Elephant's Peach Badge",
    base: [2, 4, 6, 8, 10].map((total) => ({ total })),
    plus: [4, 6, 8, 10, 12].map((total) => ({ total })),
  },
];
