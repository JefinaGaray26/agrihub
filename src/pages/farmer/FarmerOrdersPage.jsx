
import { useAuth } from '../../auth/useAuth.js';
import OrderList from '../../components/OrderList.jsx';
import PageHero from '../../components/PageHero.jsx';

export default function FarmerOrdersPage() {
  const { profile } = useAuth();

  return (
    <main className="stack-lg farmer-orders-page">
      <PageHero
        eyebrow="AGRIHUB · FARMER CENTER"
        title="Customer Orders"
        description="Manage incoming orders, confirm purchases, update fulfillment status, and record Cash on Delivery payments when received."
        image="https://npr.brightspotcdn.com/dims4/default/1d5c88a/2147483647/strip/true/crop/4032x3024%2B0%2B0/resize/880x660%21/quality/90/?url=http%3A%2F%2Fnpr-brightspot.s3.amazonaws.com%2F67%2Fbb%2F847a8edb4a76bda25c22e362a6b1%2Fwho-cooks-photo-10.25.21+13.jpg"
        imageAlt="Fresh vegetables being packed into boxes for delivery"
      />

      <section className="farmer-orders-content">
        <OrderList role="farmer" userId={profile.id} />
      </section>
    </main>
  );
}
