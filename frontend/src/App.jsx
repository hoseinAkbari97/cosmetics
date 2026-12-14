import { Routes, Route } from 'react-router-dom';
import { ShopProvider } from './context/ShopContext.jsx';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import BlogPage from './pages/BlogPage.jsx';
import BlogPostPage from './pages/BlogPostPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AdminPage from './admin/AdminPage.jsx';

function withLayout(page) {
  return <Layout>{page}</Layout>;
}

export default function App() {
  return (
    <ShopProvider>
      <Routes>
        <Route path="/" element={withLayout(<HomePage />)} />
        <Route path="/shop" element={withLayout(<ShopPage />)} />
        <Route path="/product/:id" element={withLayout(<ProductPage />)} />
        <Route path="/about" element={withLayout(<AboutPage />)} />
        <Route path="/blog" element={withLayout(<BlogPage />)} />
        <Route path="/blog/:slug" element={withLayout(<BlogPostPage />)} />
        <Route path="/contact" element={withLayout(<ContactPage />)} />
        <Route path="/login" element={withLayout(<LoginPage />)} />
        <Route path="/register" element={withLayout(<RegisterPage />)} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={withLayout(<HomePage />)} />
      </Routes>
    </ShopProvider>
  );
}
