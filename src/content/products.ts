/**
 * Clone-and-swap content: the supply-only price list. Things a customer can buy at a fixed price and fit
 * themselves, with no installation by the business. The other way to work with the business is a quote.
 * Leave the list empty for a business that only quotes: the page, its links and the order form all disappear.
 *
 * `price` is whole dollars including GST. `id` is used in links (`?item=<id>`) and is what the lead in Pulse
 * records, with the name and the price, so change a price here and nowhere else.
 * The demo's products and prices are made up for a fictional business.
 */
export interface Product {
  id: string;
  name: string;
  /** One or two sentences: what it is and who it suits. */
  summary: string;
  price: number;
  /** What the price covers, as short lines. */
  includes: readonly string[];
}

export const products: readonly Product[] = [
  {
    id: "kitchen-straight-3m",
    name: "Flat-pack kitchen, straight run up to 3 m",
    summary: "Base and wall cabinets for one wall, cut to your measurements and ready to assemble. Suits a unit, a granny flat or a rental refresh.",
    price: 6900,
    includes: ["Moisture-resistant carcasses", "Soft-close hinges and drawer runners", "Doors in 12 colours", "Laminate benchtop cut to length"],
  },
  {
    id: "kitchen-l-shape-5m",
    name: "Flat-pack kitchen, L-shape up to 5 m",
    summary: "Two runs with a corner unit, a pantry tower and a spot for the fridge. The most common layout in Brisbane homes.",
    price: 10900,
    includes: ["Corner unit with pull-out shelves", "Pantry tower 2.1 m high", "Soft-close hinges and drawer runners", "Laminate benchtop with one join"],
  },
  {
    id: "island-2400",
    name: "Island bench cabinets, 2.4 m",
    summary: "Drawer and door cabinets with finished ends and a breakfast-bar overhang. Add it to either kitchen pack or to the kitchen you have.",
    price: 4200,
    includes: ["Six soft-close drawers", "Finished end and back panels", "Laminate benchtop with a 300 mm overhang"],
  },
  {
    id: "vanity-900",
    name: "Wall-hung vanity, 900 mm",
    summary: "Assembled two-drawer vanity with a stone top and an undermount basin. Arrives ready for your plumber.",
    price: 1890,
    includes: ["Assembled cabinet", "20 mm engineered stone top", "Undermount ceramic basin", "Wall brackets and fixings"],
  },
  {
    id: "vanity-1500-double",
    name: "Wall-hung double vanity, 1500 mm",
    summary: "Assembled four-drawer vanity with a stone top and two undermount basins, for a main bathroom or an ensuite.",
    price: 2990,
    includes: ["Assembled cabinet", "20 mm engineered stone top", "Two undermount ceramic basins", "Wall brackets and fixings"],
  },
  {
    id: "laundry-1800",
    name: "Flat-pack laundry, 1.8 m",
    summary: "Base cabinets, a tall broom cupboard and a benchtop that sits over a front-loading washer and dryer.",
    price: 2450,
    includes: ["Moisture-resistant carcasses", "Tall broom cupboard", "Laminate benchtop", "Cut-out for a drop-in tub"],
  },
];
