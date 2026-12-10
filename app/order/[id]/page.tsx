import type { Metadata } from "next";
import { Clock, CheckCircle2, PackageCheck, XCircle, HelpCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getPublishedContent } from "@/lib/site/server";
import { fillText } from "@/lib/site/texts";
import { Footer } from "../../components/Footer";
import { SimpleHeader } from "../../components/SiteHeader";

export async function generateMetadata(): Promise<Metadata> {
  const { texts, settings } = await getPublishedContent();
  return { title: `${texts["order.pageTitle"]} — ${settings.siteName}`, robots: { index: false }, alternates: { canonical: null } };
}

type OrderItem = {
  id: string;
  title: string;
  price: number;
  quantity: number;
  variant?: string | null;
};

type OrderStatus = {
  status: string;
  customer_name: string;
  items: OrderItem[];
  total: number;
  created_at: string;
};

const STATUS_INFO: Record<string, { icon: typeof Clock; className: string }> = {
  pending: { icon: Clock, className: "bg-amber-100 text-amber-700" },
  confirmed: { icon: CheckCircle2, className: "bg-blue-100 text-blue-700" },
  delivered: { icon: PackageCheck, className: "bg-green-100 text-green-700" },
  cancelled: { icon: XCircle, className: "bg-red-100 text-red-700" },
};

async function getOrderStatus(id: string): Promise<OrderStatus | null> {
  const { data, error } = await supabase.rpc("get_order_status", { order_id: id }).single();
  if (error || !data) return null;
  return data as OrderStatus;
}

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [order, content] = await Promise.all([getOrderStatus(id), getPublishedContent()]);
  const cur = content.settings.currency || "$";
  const tx = (key: string, vars?: Record<string, string | number>) => fillText(content.texts[key] ?? key, vars);
  const subtotal = order?.items.reduce((s, i) => s + i.price * i.quantity, 0) ?? 0;
  const deliveryFee = order ? order.total - subtotal : 0;
  // No fee saved although the order is under the free-delivery amount: the
  // price for that area is confirmed on WhatsApp.
  const threshold = content.settings.freeDeliveryThreshold;
  const deliveryTbc = deliveryFee <= 0 && threshold > 0 && subtotal < threshold;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SimpleHeader />

      <main className="flex-1 px-4 md:px-6 lg:px-10 py-10 md:py-16">
        <div className="max-w-md mx-auto">
          {!order ? (
            <div className="text-center py-10">
              <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                <HelpCircle size={24} className="text-muted-foreground" />
              </div>
              <h1
                className="text-xl font-bold text-foreground mb-2"
                style={{ fontFamily: "var(--font-display-family)" }}
              >
                {tx("order.notFoundTitle")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {tx("order.notFoundText")}
              </p>
            </div>
          ) : (
            <>
              {(() => {
                const status = STATUS_INFO[order.status] ? order.status : "pending";
                const info = STATUS_INFO[status];
                const Icon = info.icon;
                return (
                  <div className="text-center mb-8">
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${info.className}`}
                    >
                      <Icon size={28} />
                    </div>
                    <h1
                      className="text-2xl font-bold text-foreground mb-1"
                      style={{ fontFamily: "var(--font-display-family)" }}
                    >
                      {tx("order.title", {
                        name: order.customer_name.split(" ")[0],
                        status: tx(`order.${status}`).toLowerCase(),
                      })}
                    </h1>
                    <p className="text-sm text-muted-foreground">{tx(`order.${status}Text`)}</p>
                  </div>
                );
              })()}

              <div className="bg-card rounded-2xl border border-border overflow-hidden mb-6">
                <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">{tx("checkout.summary")}</h3>
                  <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
                    {tx("checkout.items", { n: order.items.reduce((s, i) => s + i.quantity, 0) })}
                  </span>
                </div>
                <div className="px-5 py-4 space-y-3">
                  {order.items.map((item, i) => (
                    <div key={`${item.id}-${i}`} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {item.title}
                          {item.variant ? ` (${item.variant})` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                      </div>
                      <p className="text-sm font-bold text-primary shrink-0">
                        {cur}
                        {(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="px-5 py-4 border-t border-border space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{tx("cart.subtotal")}</span>
                    <span className="font-medium">
                      {cur}
                      {subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{tx("cart.delivery")}</span>
                    {deliveryTbc ? (
                      <span className="text-muted-foreground text-right">{tx("cart.deliveryTbc")}</span>
                    ) : deliveryFee <= 0 ? (
                      <span className="text-green-600 font-semibold">{tx("cart.free")}</span>
                    ) : (
                      <span className="font-medium">
                        {cur}
                        {deliveryFee.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between font-bold pt-2 border-t border-border mt-1">
                    <span>{tx("cart.total")}</span>
                    <span className="text-primary">
                      {deliveryTbc ? tx("cart.plusDelivery", { amount: `${cur}${order.total.toFixed(2)}` }) : `${cur}${order.total.toFixed(2)}`}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {tx("order.orderedOn", { date: new Date(order.created_at).toLocaleDateString() })}
              </p>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
