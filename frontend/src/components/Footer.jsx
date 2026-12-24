import { Link } from 'react-router-dom';

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-16 text-white">
      {/* Back to Top */}
      <button
        type="button"
        onClick={scrollToTop}
        className="w-full bg-[#37475a] hover:bg-[#485769] text-xs font-medium py-3.5 text-center transition-colors cursor-pointer"
      >
        Back to top
      </button>

      {/* Main Links */}
      <div className="bg-[#232f3e]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div>
            <h4 className="font-bold text-white mb-3">Get to Know Us</h4>
            <ul className="space-y-2 text-xs text-[#ddd]">
              <li>
                <Link to="/" className="hover:underline">About Cartora</Link>
              </li>
              <li>
                <Link to="/shop" className="hover:underline">Explore Catalog</Link>
              </li>
              <li>
                <Link to="/shop?sort=newest" className="hover:underline">New Releases</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-3">Shop by Category</h4>
            <ul className="space-y-2 text-xs text-[#ddd]">
              <li>
                <Link to="/shop?category=Audio" className="hover:underline">Audio &amp; Headphones</Link>
              </li>
              <li>
                <Link to="/shop?category=Electronics" className="hover:underline">Electronics</Link>
              </li>
              <li>
                <Link to="/shop?category=Apparel" className="hover:underline">Apparel</Link>
              </li>
              <li>
                <Link to="/shop?category=Home+%26+Living" className="hover:underline">Home &amp; Living</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-3">Your Account</h4>
            <ul className="space-y-2 text-xs text-[#ddd]">
              <li>
                <Link to="/login" className="hover:underline">Customer Sign In</Link>
              </li>
              <li>
                <Link to="/register" className="hover:underline">Create Account</Link>
              </li>
              <li>
                <Link to="/profile?tab=orders" className="hover:underline">Your Orders</Link>
              </li>
              <li>
                <Link to="/cart" className="hover:underline">Shopping Cart</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white mb-3">Store Administration</h4>
            <ul className="space-y-2 text-xs text-[#ddd]">
              <li>
                <Link to="/admin/login" className="hover:underline text-[#febd69]">
                  Admin Central Login
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:underline">Admin Dashboard</Link>
              </li>
              <li>
                <Link to="/admin/products" className="hover:underline">Manage Products</Link>
              </li>
              <li>
                <Link to="/admin/orders" className="hover:underline">Manage Orders</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="bg-[#131921] border-t border-white/10 py-6 px-4 text-center">
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-base font-extrabold tracking-tight">
            cartora<span className="text-[#febd69]">.in</span>
          </span>
          <p className="text-xs text-[#ccc]">
            © {new Date().getFullYear()} Cartora · Built with MongoDB, Express, React &amp; Node.js
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
