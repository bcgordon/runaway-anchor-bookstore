// What you can order: at the bar downstairs, what is on its printed card, and in the shop, what is on the chalkboard behind the counter.
// notes: the bar's own words, from runawayanchor.com/seasonal-menu. glass: which one it comes in (src/drink.js). liquid, garnish, foam: what is in it
export const BAR_MENU = { title: 'The Runaway Anchor', season: 'Holiday 2026', drinks: [
  { name: 'Spiced Cranberry Margarita', with: 'Tequila, Orange Liqueur, Cranberry, Lime, Cinnamon', notes: 'The Spiced Cranberry Margarita returns from Holiday 2024.', glass: 'coupe', liquid: '#b3283a', garnish: 'lime' },
  { name: 'Wild Irish Rose', with: 'Irish Whiskey, Honey, Lemon, All Spice, Cherry Heering', notes: 'It’s inspired by the Wildest Redhead, swaps the Scotch for Irish whiskey, and was a hit at a recent Center for Irish Music event.', glass: 'coupe', liquid: '#b4501e', garnish: 'cherry' },
  { name: 'You’ll Shoot Your Eye Out', with: 'Aged Rum, Benedictine, Becherovka Herbal Liqueur, Cinnamon Simple Syrup, Ango', notes: 'You’ll Shoot Your Eye Out, our nod to A Christmas Story, is back from last year with aged rum, Benedictine and Becherovka.', glass: 'rocks', liquid: '#a85a1c', garnish: 'stick' },
  { name: 'Hot Buttered Rum', with: 'Black Rum, Butter, Brown Sugar, Cinnamon, Clove, Allspice, Vanilla Extract, Cinnamon Stick', notes: 'Hot Buttered Rum, served by the mug, has been on every holiday menu since our first in 2023.', glass: 'mug', china: '#2c4a3e', liquid: '#c08a45', garnish: 'stick' },
  { name: 'Linus’s Folly', with: 'Rum, Averna, Spiced Simple, Ginger, Cardamom', notes: 'Linus’s Folly debuted this past Halloween and takes over the dessert-drink spot usually held by the Golden Cadillac.', glass: 'coupe', liquid: '#6e3216' },
  { name: 'Wallace and Davis', with: 'Bourbon, Cherry Heering, Chocolate Bitters', notes: 'Wallace and Davis, named for the song-and-dance pair in White Christmas, was on our very first holiday menu in 2023.', glass: 'rocks', liquid: '#8e2c16', garnish: 'cherry' },
  { name: 'Shoddy Toddy', with: 'Bourbon, Benedictine, Lemon, Demerara, Angostura', notes: 'Our Godfather’s Cocktail is an Anders Erickson original. It’s made for cold nights.', glass: 'toddy', liquid: '#c98a35', garnish: 'lemon' },
  { name: 'Hygge', with: 'Chai Syrup, Cinnamon Syrup, Cream', notes: 'We’ve learned it also goes beautifully with aquavit: add 1 to 2 oz and it becomes the Handwarmer.', glass: 'mug', china: '#e9e2d4', liquid: '#e2c49c', foam: true },
] };
export const SHOP_MENU = { title: 'The Meadows', season: 'Coffee and tea', drinks: [
  { name: 'Drip', with: 'The coffee of the day, black', glass: 'mug', china: '#e9e2d4', liquid: '#2a1208' },
  { name: 'Espresso', with: 'One short, dark shot', glass: 'demi', china: '#e9e2d4', liquid: '#7a4218' },
  { name: 'Cortado', with: 'Espresso and as much warm milk', glass: 'tumbler', liquid: '#a8744a', foam: true },
  { name: 'Cappuccino', with: 'Espresso, steamed milk, and a deep foam', glass: 'cup', china: '#e9e2d4', liquid: '#c89a68', foam: true },
  { name: 'Flat White', with: 'Espresso under silky milk', glass: 'cup', china: '#2d5148', liquid: '#b98a5c', foam: true },
  { name: 'Mocha', with: 'Espresso, chocolate, steamed milk', glass: 'mug', china: '#2c4a3e', liquid: '#6d3c20', foam: true },
  { name: 'Loose Leaf Tea', with: 'Black tea, no milk unless you ask', glass: 'cup', china: '#e9e2d4', liquid: '#a4501a' },
  { name: 'Hot Cider', with: 'Pressed apples, cinnamon, orange peel', glass: 'toddy', liquid: '#b86a1c', garnish: 'stick' },
] };
export const MENUS = { bar: BAR_MENU, shop: SHOP_MENU }, DRINKS = [...BAR_MENU.drinks, ...SHOP_MENU.drinks]; // a friend is only told which place in this list
