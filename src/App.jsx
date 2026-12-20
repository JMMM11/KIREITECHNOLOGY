import { lazy, Suspense } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import Layout from './components/layout/Layout.jsx';
import Cargando from './components/ui/Cargando.jsx';
import LimiteError from './components/layout/LimiteError.jsx';
import Inicio from './pages/Inicio.jsx';

const Catalogo = lazy(() => import('./pages/Catalogo.jsx'));
const Producto = lazy(() => import('./pages/Producto.jsx'));
const CarritoPagina = lazy(() => import('./pages/CarritoPagina.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Pago = lazy(() => import('./pages/Pago.jsx'));
const Anime = lazy(() => import('./pages/Anime.jsx'));
const Aroma = lazy(() => import('./pages/Aroma.jsx'));
const Reparaciones = lazy(() => import('./pages/Reparaciones.jsx'));
const Ayuda = lazy(() => import('./pages/Ayuda.jsx'));
const Legal = lazy(() => import('./pages/Legal.jsx'));
const Contacto = lazy(() => import('./pages/Contacto.jsx'));
const NoEncontrada = lazy(() => import('./pages/NoEncontrada.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Cuenta = lazy(() => import('./pages/Cuenta.jsx'));

export default function App() {
  const [ubicacion] = useLocation();
  // El panel va sin el encabezado ni el pie de la tienda.
  if (ubicacion.startsWith('/admin')) {
    return <LimiteError ubicacion={ubicacion}><Suspense fallback={<Cargando />}><Admin /></Suspense></LimiteError>;
  }
  return (
    <Layout>
      <LimiteError ubicacion={ubicacion}>
        <Suspense fallback={<Cargando />}>
          <Switch>
            <Route path="/" component={Inicio} />
            <Route path="/tecnologia/:categoria?" component={Catalogo} />
            <Route path="/buscar/:q?">{(params) => <Catalogo key={params.q ?? ''} params={params} buscar />}</Route>
            <Route path="/producto/:slug" component={Producto} />
            <Route path="/carrito" component={CarritoPagina} />
            <Route path="/checkout" component={Checkout} />
            <Route path="/pago" component={Pago} />
            <Route path="/aroma" component={Aroma} />
            <Route path="/anime" component={Anime} />
            <Route path="/reparaciones" component={Reparaciones} />
            <Route path="/ayuda/:seccion?" component={Ayuda} />
            <Route path="/devoluciones">{() => <Legal params={{ doc: 'devoluciones' }} />}</Route>
            {/* La política de devoluciones vivía aquí: los enlaces viejos llevan a la nueva dirección. */}
            <Route path="/legal/devoluciones"><Redirect to="/devoluciones" replace /></Route>
            <Route path="/legal/:doc?" component={Legal} />
            <Route path="/contacto" component={Contacto} />
            <Route path="/cuenta/:seccion?/:id?" component={Cuenta} />
            <Route component={NoEncontrada} />
          </Switch>
        </Suspense>
      </LimiteError>
    </Layout>
  );
}
