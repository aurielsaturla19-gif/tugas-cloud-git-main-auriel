/**
 * CoffeeBreww — Menu Catalog, Partners & Initial Order History Data
 * Owner: Auriel Saturlah (NIM 241011700417)
 */
(function (global) {
  'use strict';

  const MENU_ITEMS = [
    // COFFEE
    {
      id: 'cb-cappuccino',
      name: 'Cappuccino',
      category: 'Coffee',
      price: 25000,
      largeAddon: 6000,
      badge: 'Best Seller',
      image: 'assets/images/cappuccino.jpg',
      description: 'Espresso arabika Gayo berpadu susu segar kukus dan microfoam lembut bertabur bubuk kakao.',
    },
    {
      id: 'cb-latte',
      name: 'Coffee Latte',
      category: 'Coffee',
      price: 27000,
      largeAddon: 6000,
      badge: 'Signature',
      image: 'assets/images/latte.jpg',
      description: 'Racikan double espresso house blend dengan susu creamy dingin yang seimbang dan halus.',
    },
    {
      id: 'cb-americano',
      name: 'Americano',
      category: 'Coffee',
      price: 22000,
      largeAddon: 5000,
      badge: 'Classic',
      image: 'assets/images/americano.jpg',
      description: 'Ekstraksi espresso segar dengan air mineral dingin dan es kristal untuk rasa kopi yang bersih.',
    },
    {
      id: 'cb-v60',
      name: 'V60 Pour Over',
      category: 'Coffee',
      price: 32000,
      largeAddon: 8000,
      badge: 'Single Origin',
      image: 'assets/images/v60.jpg',
      description: 'Seduhan manual V60 biji Flores & Toraja dengan aroma floral, citrus cerah, dan aftertaste manis.',
    },
    {
      id: 'cb-caramel-latte',
      name: 'Caramel Macchiato',
      category: 'Coffee',
      price: 30000,
      largeAddon: 6000,
      badge: 'Sweet Brew',
      image: 'assets/images/latte.jpg',
      description: 'Lapisan susu vanila lembut, espresso panggang medium, dan saus karamel bakar rumahan.',
    },
    {
      id: 'cb-espresso-tonic',
      name: 'Cold Brew Tonic',
      category: 'Coffee',
      price: 29000,
      largeAddon: 6000,
      badge: 'Refreshing',
      image: 'assets/images/v60.jpg',
      description: 'Cold brew 16 jam dipadu sparkling tonic water menyegarkan dengan sentuhan kulit jeruk.',
    },

    // NON COFFEE
    {
      id: 'cb-matcha',
      name: 'Matcha Latte',
      category: 'Non Coffee',
      price: 28000,
      largeAddon: 6000,
      badge: 'Uji Matcha',
      image: 'assets/images/matcha.jpg',
      description: 'Bubuk matcha Jepang grade seremonial dikocok halus bersama susu segar dingin dan es.',
    },
    {
      id: 'cb-hojicha',
      name: 'Roasted Hojicha',
      category: 'Non Coffee',
      price: 29000,
      largeAddon: 6000,
      badge: 'Toasty',
      image: 'assets/images/cappuccino.jpg',
      description: 'Teh hijau panggang beraroma kacang hangat dengan susu oat lembut yang rendah kafein.',
    },
    {
      id: 'cb-choco',
      name: 'Belgian Chocolate',
      category: 'Non Coffee',
      price: 26000,
      largeAddon: 6000,
      badge: 'Creamy',
      image: 'assets/images/latte.jpg',
      description: 'Cokelat hitam Belgia 70% kaya rasa dipadukan susu dingin creamy tanpa rasa pahit berlebih.',
    },

    // FOOD
    {
      id: 'cb-katsu-sando',
      name: 'Smoked Beef Croissant',
      category: 'Food',
      price: 38000,
      largeAddon: 8000,
      badge: 'Savory',
      image: 'assets/images/croissant.jpg',
      description: 'Croissant mentega renyah berisi smoked beef panggang, keju cheddar leleh, dan saus mustard madu.',
    },
    {
      id: 'cb-truffle-toast',
      name: 'Truffle Egg Brioche',
      category: 'Food',
      price: 36000,
      largeAddon: 7000,
      badge: 'Brunch',
      image: 'assets/images/croissant.jpg',
      description: 'Roti brioche panggang mentega dengan scrambled egg lembut dan sentuhan minyak truffle aromatik.',
    },

    // SNACK
    {
      id: 'cb-croissant',
      name: 'Butter Croissant Duo',
      category: 'Snack',
      price: 26000,
      largeAddon: 8000,
      badge: 'Fresh Baked',
      image: 'assets/images/croissant.jpg',
      description: 'Croissant mentega Prancis berlapis renyah dan pain au chocolat hangat baru keluar dari oven.',
    },
    {
      id: 'cb-almond-danish',
      name: 'Almond Chocolate Puff',
      category: 'Snack',
      price: 28000,
      largeAddon: 7000,
      badge: 'Crispy',
      image: 'assets/images/croissant.jpg',
      description: 'Pastry berlapis renyah dengan isian cokelat gelap dan taburan kacang almond panggang.',
    },

    // DESSERT
    {
      id: 'cb-affogato',
      name: 'Espresso Affogato',
      category: 'Dessert',
      price: 30000,
      largeAddon: 6000,
      badge: 'Sweet Treat',
      image: 'assets/images/v60.jpg',
      description: 'Es krim vanila bean premium disiram espresso panas segar untuk perpaduan dingin dan hangat.',
    },
    {
      id: 'cb-tiramisu',
      name: 'CoffeeBreww Tiramisu',
      category: 'Dessert',
      price: 34000,
      largeAddon: 8000,
      badge: 'Chef Choice',
      image: 'assets/images/cappuccino.jpg',
      description: 'Biskuit savoiardi celup espresso dengan krim mascarpone lembut dan taburan cokelat bubuk.',
    },
  ];

  const PARTNERS = [
    {
      name: 'Gayo Highlands Co-op',
      tag: 'Aceh Single Origin',
      desc: 'Mitra petani dataran tinggi Aceh Tengah pemasok biji Arabika grade 1 dengan proses washed & honey.',
    },
    {
      name: 'Toraja Sapan Roastery',
      tag: 'Sulawesi Roaster',
      desc: 'Roastery artisan yang memanggang house blend CoffeeBreww setiap minggu untuk kesegaran optimal.',
    },
    {
      name: 'Levant Bakery Studio',
      tag: 'Artisan Pastry',
      desc: 'Dapur roti lokal penyedia croissant mentega Prancis dan pastry segar setiap pagi pukul 06.00.',
    },
    {
      name: 'Paws & Beans Shelter',
      tag: 'Community Care',
      desc: 'Shelter hewan lokal penerima program donasi rutin CoffeeBreww setiap transaksi pelanggan.',
    },
  ];

  const INITIAL_HISTORY = [
    {
      orderId: 'CB-2410',
      date: '2026-12-08 15:20',
      mode: 'Dine in',
      customerName: 'Auriel Saturlah',
      customerNim: '241011700417',
      items: [
        { name: 'Cappuccino', size: 'Large', qty: 1, unitPrice: 31000 },
        { name: 'Butter Croissant Duo', size: 'Small', qty: 1, unitPrice: 26000 },
      ],
      subtotal: 57000,
      deliveryFee: 0,
      discount: 10000,
      grandTotal: 47000,
      status: 'Completed',
    },
  ];

  global.CoffeeBrewwData = {
    MENU_ITEMS,
    PARTNERS,
    INITIAL_HISTORY,
  };
})(window);
