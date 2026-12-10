// Every fixed sentence of the shop (cart, checkout, product page...) with its
// default wording. The editor lists them so they can all be rewritten.
// {placeholders} are filled in by the site.

export type TextDef = { key: string; value: string; label: string; group: string };

const defs: [string, string, string, string][] = [
  // group, key, default, label (French, for the editor)
  ["Catalogue", "catalog.searchPlaceholder", "Search products...", "Recherche (texte grisé)"],
  ["Catalogue", "catalog.allCategories", "All", "Bouton « toutes les catégories »"],
  ["Catalogue", "catalog.shopAll", "Shop All", "Titre du catalogue complet"],
  ["Catalogue", "catalog.productOne", "product", "Mot « produit » (1)"],
  ["Catalogue", "catalog.productMany", "products", "Mot « produits » (plusieurs)"],
  ["Catalogue", "catalog.acrossAll", "across all categories", "Fin de phrase « toutes catégories »"],
  ["Catalogue", "catalog.inCategory", "in {category}", "Fin de phrase « dans une catégorie »"],
  ["Catalogue", "catalog.emptyTitle", "No products found", "Aucun produit : titre"],
  ["Catalogue", "catalog.emptyText", "Try a different search or category", "Aucun produit : texte"],
  ["Catalogue", "catalog.loading", "Loading products…", "Chargement"],
  ["Catalogue", "product.outOfStock", "Out of Stock", "Rupture de stock"],
  ["Catalogue", "product.chooseShade", "Choose a shade", "Choisir une teinte (bulle)"],
  ["Catalogue", "card.addToCart", "Add to cart", "Fiche produit : bouton Ajouter"],
  ["Catalogue", "card.chooseShade", "Choose shade", "Fiche produit : bouton Choisir la teinte"],
  ["Catalogue", "card.added", "Added ✓", "Fiche produit : ajouté"],
  ["Catalogue", "badge.bestSeller", "Best Seller", "Badge Best-seller"],
  ["Catalogue", "badge.new", "New", "Badge Nouveau"],
  ["Catalogue", "badge.sale", "Sale", "Badge Promo"],

  ["Page produit", "product.back", "Back to catalog", "Retour au catalogue"],
  ["Page produit", "product.share", "Share", "Partager"],
  ["Page produit", "product.shared", "Shared!", "Partagé"],
  ["Page produit", "product.reviews", "({n} reviews)", "Nombre d'avis"],
  ["Page produit", "product.off", "{n}% off", "Pourcentage de réduction"],
  ["Page produit", "product.shade", "Shade", "Teinte"],
  ["Page produit", "product.variantOut", " (out of stock)", "Teinte épuisée"],
  ["Page produit", "product.quantity", "Quantity", "Quantité"],
  ["Page produit", "product.addToCart", "Add to Cart — {price}", "Bouton Ajouter au panier"],
  ["Page produit", "product.added", "Added to Cart!", "Ajouté au panier"],
  ["Page produit", "product.eta", "Estimated delivery: 2–4 business days", "Délai de livraison"],
  ["Page produit", "product.cod", "Cash on Delivery available", "Paiement à la livraison"],
  ["Page produit", "product.shareText", "Check out {title} on {site} — {price}", "Message de partage"],

  ["Panier", "cart.title", "Shopping Cart ({n})", "Titre du panier (mobile)"],
  ["Panier", "cart.drawerTitle", "Cart ({n})", "Titre du panier (ordinateur)"],
  ["Panier", "cart.emptyTitle", "Your cart is empty", "Panier vide : titre"],
  ["Panier", "cart.emptyText", "Add some gorgeous products to get started!", "Panier vide : texte"],
  ["Panier", "cart.emptyButton", "Browse Products", "Panier vide : bouton"],
  ["Panier", "cart.freeHint", "Add {amount} more for free delivery! 🚚", "Message livraison offerte"],
  ["Panier", "cart.subtotal", "Subtotal", "Sous-total"],
  ["Panier", "cart.delivery", "Delivery", "Livraison"],
  ["Panier", "cart.free", "Free", "Gratuit"],
  ["Panier", "cart.total", "Total", "Total"],
  ["Panier", "cart.deliveryLater", "Calculated at checkout", "Livraison : avant d'avoir choisi la zone"],
  ["Panier", "cart.deliveryTbc", "Confirmed on WhatsApp", "Livraison : prix à confirmer"],
  ["Panier", "cart.plusDelivery", "{amount} + delivery", "Total quand la livraison est à confirmer"],
  ["Panier", "cart.checkout", "Proceed to Checkout", "Bouton Commander"],
  ["Panier", "cart.cod", "💳 Cash on Delivery only", "Mention paiement"],
  ["Panier", "cart.viewCart", "View Cart", "Bouton flottant (mobile)"],
  ["Panier", "cart.open", "Open cart", "Bouton panier (accessibilité)"],

  ["Commande", "checkout.back", "Back to cart", "Retour au panier"],
  ["Commande", "checkout.title", "Delivery Details", "Titre"],
  ["Commande", "checkout.subtitle", "We'll confirm your order via WhatsApp", "Sous-titre"],
  ["Commande", "checkout.name", "Full Name *", "Champ nom"],
  ["Commande", "checkout.namePlaceholder", "e.g. Sarah Johnson", "Nom (exemple grisé)"],
  ["Commande", "checkout.phone", "Phone Number *", "Champ téléphone"],
  ["Commande", "checkout.phonePlaceholder", "please enter your phone number", "Téléphone (texte grisé)"],
  ["Commande", "checkout.phoneError", "Enter a valid 8-digit Lebanese number", "Erreur téléphone"],
  ["Commande", "checkout.area", "Delivery Area *", "Champ zone de livraison"],
  ["Commande", "checkout.areaPlaceholder", "Choose your area", "Zone (texte avant de choisir)"],
  ["Commande", "checkout.areaTbc", "The delivery fee for this area will be confirmed with you on WhatsApp.", "Message zone hors Beirut"],
  ["Commande", "checkout.address", "Delivery Address *", "Champ adresse"],
  ["Commande", "checkout.addressPlaceholder", "Area, street, building, floor...", "Adresse (texte grisé)"],
  ["Commande", "checkout.notes", "Order Notes", "Champ remarques"],
  ["Commande", "checkout.optional", "(optional)", "Mention (facultatif)"],
  ["Commande", "checkout.notesPlaceholder", "Any special requests or shade preferences...", "Remarques (texte grisé)"],
  ["Commande", "checkout.etaLabel", "Estimated delivery:", "Délai : libellé"],
  ["Commande", "checkout.etaValue", "2–4 business days", "Délai : valeur"],
  ["Commande", "checkout.codTitle", "Cash on Delivery only", "Paiement : titre"],
  ["Commande", "checkout.codText", "— pay when your order arrives", "Paiement : texte"],
  ["Commande", "checkout.place", "Place Order via WhatsApp", "Bouton Commander sur WhatsApp"],
  ["Commande", "checkout.fillRequired", "Please fill in all required fields", "Champs obligatoires"],
  ["Commande", "checkout.summary", "Order Summary", "Récapitulatif"],
  ["Commande", "checkout.items", "{n} items", "Nombre d'articles"],
  ["Commande", "checkout.qty", "Qty: {n}", "Quantité"],

  ["Confirmation", "confirm.title", "Thank you, {name}!", "Titre"],
  ["Confirmation", "confirm.text", "Your order has been sent via WhatsApp. Our team will confirm your order shortly! 💌", "Texte"],
  ["Confirmation", "confirm.waTitle", "Order sent via WhatsApp ✓", "Encadré WhatsApp : titre"],
  ["Confirmation", "confirm.waText", "You'll receive a confirmation message shortly", "Encadré WhatsApp : texte"],
  ["Confirmation", "confirm.track", "Track your order", "Bouton Suivre ma commande"],
  ["Confirmation", "confirm.continue", "Continue Shopping 🌸", "Bouton Continuer"],
  ["Confirmation", "confirm.there", "there", "Prénom par défaut"],

  ["Mes commandes", "orders.pageTitle", "My orders", "Titre de l'onglet"],
  ["Mes commandes", "orders.title", "My orders", "Titre"],
  ["Mes commandes", "orders.subtitle", "Orders placed from this phone or computer.", "Sous-titre"],
  ["Mes commandes", "orders.emptyTitle", "No orders yet", "Aucune commande : titre"],
  ["Mes commandes", "orders.emptyText", "Orders you place on this device will show up here, so you can follow them.", "Aucune commande : texte"],
  ["Mes commandes", "orders.emptyButton", "Start shopping", "Aucune commande : bouton"],
  ["Mes commandes", "orders.placedOn", "Order of {date}", "Date de la commande"],
  ["Mes commandes", "orders.items", "{n} item(s)", "Nombre d'articles"],
  ["Mes commandes", "orders.track", "Track", "Bouton Suivre"],
  ["Mes commandes", "orders.help", "Can't find an order? Message us on WhatsApp.", "Aide (lien WhatsApp)"],
  ["Suivi de commande", "order.pageTitle", "Track your order", "Titre de l'onglet"],
  ["Suivi de commande", "order.title", "Hi {name}, your order is {status}", "Titre"],
  ["Suivi de commande", "order.notFoundTitle", "Order not found", "Commande introuvable : titre"],
  ["Suivi de commande", "order.notFoundText", "This tracking link looks invalid or the order no longer exists.", "Commande introuvable : texte"],
  ["Suivi de commande", "order.orderedOn", "Ordered on {date}", "Date de commande"],
  ["Suivi de commande", "order.pending", "Pending", "Statut En attente"],
  ["Suivi de commande", "order.pendingText", "We've received your order and will confirm it shortly.", "En attente : message"],
  ["Suivi de commande", "order.confirmed", "Confirmed", "Statut Confirmée"],
  ["Suivi de commande", "order.confirmedText", "Your order is confirmed and is being prepared.", "Confirmée : message"],
  ["Suivi de commande", "order.delivered", "Delivered", "Statut Livrée"],
  ["Suivi de commande", "order.deliveredText", "Your order has been delivered. Enjoy! 🎉", "Livrée : message"],
  ["Suivi de commande", "order.cancelled", "Cancelled", "Statut Annulée"],
  ["Suivi de commande", "order.cancelledText", "This order was cancelled. Message us on WhatsApp if that's unexpected.", "Annulée : message"],
];

export const TEXT_DEFS: TextDef[] = defs.map(([group, key, value, label]) => ({ group, key, value, label }));

export const DEFAULT_TEXTS: Record<string, string> = Object.fromEntries(
  TEXT_DEFS.map((d) => [d.key, d.value])
);

export const TEXT_GROUPS = Array.from(new Set(TEXT_DEFS.map((d) => d.group)));

/** Fills {placeholders}. */
export function fillText(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
