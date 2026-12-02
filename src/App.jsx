import React, { useEffect } from 'react'
import LedgerPage from './page/ledger/ledger';
import SiteAnalyticsPage from './page/site-analytics/site-analytics';
import DemoStoresPage from './page/demo-stores/demo-stores';
import DemoStoreEditPage from './page/demo-stores/demo-store-edit';
import ProspectsPage from './page/prospects/prospects';
import { hideSplash } from './lib/splash'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layout/dashboard-layout'
import Login from './page/login/login'
import Theme  from './page/theme/theme'
import Dashboard from './page/dashboard/dashboard'
import Niche from './page/niche/niche'
import Setting from './page/setting/setting'
import CustomThemes from './page/custom-themes/custom-themes'
import Bans from './page/bans/bans'
import BadWords from './page/bad-words/bad-words'
import User from './page/user/user'
import UserShow from './page/user/show'
import Stores from './page/stores/stores'
import Orders from './page/orders/orders'
import Products from './page/products/products'
import PlanPage from './page/plan/plan'
import CouponPage from './page/coupon/coupon'
import Message from './page/message/message'
import CategoryNiche from './page/category-niche/category-niche'
import ImageAdminPage from './page/image/image'
import ConfirmationAdmin from './page/confirmation/confirmation'
import LocationsAdmin from './page/locations/locations'
import MailboxPage from './page/mailbox/mailbox'
import CampaignsPage from './page/campaigns/campaigns'

export default function App() {
  // شاشة البداية تغطي تحميل الكود فقط — الجلسة تُقرأ مباشرة من التخزين
  useEffect(() => { hideSplash(); }, []);
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Dashboard />} />
                <Route path='themes' element={<Theme />} />
                <Route path='niches' element={<Niche />} />
                <Route path='categories' element={<CategoryNiche />} />
                <Route path='settings' element={<Setting />} />
                <Route path='custom-themes' element={<CustomThemes />} />
                <Route path='bans' element={<Bans />} />
                <Route path='bad-words' element={<BadWords />} />
                <Route path='users' element={<User />} />
                <Route path='users/:id' element={<UserShow />} />
                <Route path='Stores' element={<Stores />} />
                <Route path='Orders' element={<Orders />} />
                <Route path='Products' element={<Products />} />
                <Route path='Plan' element={<PlanPage />} />
                <Route path='Coupons' element={<CouponPage />} />
                <Route path='Message' element={<Message />} />
                <Route path='images' element={<ImageAdminPage />} />
                <Route path='confirmation' element={<ConfirmationAdmin />} />
                <Route path='locations' element={<LocationsAdmin />} />
                <Route path='mail' element={<MailboxPage />} />
                <Route path='ledger' element={<LedgerPage />} />
                <Route path='site-analytics' element={<SiteAnalyticsPage />} />
                <Route path='demo-stores' element={<DemoStoresPage />} />
                <Route path='demo-stores/:id' element={<DemoStoreEditPage />} />
                <Route path='prospects' element={<ProspectsPage />} />
                <Route path='campaigns' element={<CampaignsPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </GoogleOAuthProvider>
  )
}