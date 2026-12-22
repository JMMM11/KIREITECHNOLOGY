import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SITIO, TARIFAS } from '../src/data/sitio.js';
import { aplicarConfiguracion, bancoCompleto, configInicial, normalizarConfiguracion } from '../src/lib/configuracion.js';
import { erroresCategoria, normalizarCategoria, puedeBorrar } from '../src/lib/categorias.js';
import { utilidadPedido, utilidadTotal } from '../src/lib/reportes.js';

test('configuración: valores iniciales sin datos inventados', () => {
  const c = configInicial();
  assert.equal(c.whatsapp, '50761560839');
  assert.equal(c.lema, 'POWER UP YOUR BEST SELF');
  assert.deepEqual([c.ruc, c.dv, c.responsable, c.correo], ['', '', '', '']);
  assert.deepEqual(c.banco, { banco: '', titular: '', tipo: '', numero: '' });
  assert.equal(bancoCompleto(c.banco), false);
});

test('configuración: se limpia a la forma de las reglas', () => {
  const c = normalizarConfiguracion({ whatsapp: '+507 6156-0839', ruc: '  8-1-2  ', tarifas: { envioDomicilio: -3, envioPuntoEncuentro: 250, contraEntregaMinimo: 'x' }, extra: 1 });
  assert.equal(c.whatsapp, '50761560839');
  assert.equal(c.ruc, '8-1-2');
  assert.equal(c.extra, undefined);
  assert.equal(c.tarifas.envioDomicilio, 500);   // inválida: queda la de la tienda, nunca vacía
  assert.equal(c.tarifas.envioPuntoEncuentro, 250);
  assert.equal(c.tarifas.contraEntregaMinimo, 3000);
  assert.deepEqual(Object.keys(c).sort(), ['aviso', 'banco', 'correo', 'direccion', 'dv', 'franja', 'legal', 'lema', 'responsable', 'ruc', 'tarifas', 'telefono', 'whatsapp', 'yappy']);
});

test('configuración: se aplica a SITIO y TARIFAS', () => {
  const antes = configInicial();
  try {
    aplicarConfiguracion({ ...antes, whatsapp: '50760000000', tarifas: { ...antes.tarifas, envioDomicilio: 700 } });
    assert.equal(SITIO.whatsapp, '50760000000');
    assert.equal(TARIFAS.envioDomicilio, 700);
  } finally { aplicarConfiguracion(antes); }
});

test('categorías: forma, validación y cuándo se pueden borrar', () => {
  assert.deepEqual(normalizarCategoria({ seccion: 'x', nombre: ' Gaming ', orden: 1.5 }), { seccion: 'tecnologia', nombre: 'Gaming', frase: '', orden: 99, visible: true });
  assert.ok(erroresCategoria({ nombre: '' }).nombre);
  assert.ok(erroresCategoria({ nombre: 'A', id: 'Con Espacio' }, { nueva: true }).id);
  assert.ok(erroresCategoria({ nombre: 'A', id: 'gaming' }, { nueva: true, ids: ['gaming'] }).id);
  assert.deepEqual(erroresCategoria({ nombre: 'A', id: 'nueva-cat' }, { nueva: true, ids: ['gaming'] }), {});
  assert.match(puedeBorrar('aroma', []), /sección/);
  assert.match(puedeBorrar('gaming', [{ categoriaId: 'gaming' }]), /1 producto/);
  assert.equal(puedeBorrar('gaming', []), '');
});

test('ganancia por pedido y total, sin inventar costos que faltan', () => {
  const p = { estado: 'entregado', items: [{ productoId: 'a', nombre: 'A', precioCentavos: 1000, cantidad: 2 }, { productoId: 'b', nombre: 'B', precioCentavos: 500, cantidad: 1 }] };
  assert.deepEqual(utilidadPedido(p, { a: 400, b: 100 }), { ingreso: 2500, costo: 900, utilidad: 1600, completa: true, sinCosto: [] });
  assert.equal(utilidadPedido(p, { a: 400 }).completa, false);
  const t = utilidadTotal([p, { ...p, estado: 'recibido' }, { ...p, estado: 'cancelado' }], { a: 400 });
  assert.deepEqual([t.pedidos, t.ingreso, t.costo, t.incompletos], [1, 2500, 800, 1]);
});

test('configuración: franja de Inicio y textos legales', async () => {
  const { LEGAL } = await import('../src/data/textos.js');
  const { aTextoLegal, deTextoLegal } = await import('../src/lib/textoLegal.js');
  // Cada documento legal pasa a texto y vuelve igual: el panel los muestra como texto sin perder nada.
  for (const d of LEGAL) assert.deepEqual(deTextoLegal(aTextoLegal(d.parrafos)), d.parrafos, d.id);
  assert.deepEqual(deTextoLegal('## Uno\nlínea a\nlínea b\n- x\n- y\n\nfin'), ['## Uno', 'línea a línea b', ['x', 'y'], 'fin']);

  const c = normalizarConfiguracion({ franja: { garantiaValor: 30, garantiaUnidad: ' días ', garantiaTexto: '', otra: 1 }, legal: { privacidad: '  Hola  ', versionPrivacidad: '' } });
  assert.deepEqual(c.franja, { ...configInicial().franja, garantiaValor: 30, garantiaUnidad: 'días' });   // vacío = texto de siempre
  assert.equal(c.legal.privacidad, 'Hola');
  assert.equal(c.legal.terminos, '');
  assert.equal(c.legal.versionPrivacidad, SITIO.versionPrivacidad);
  assert.equal(normalizarConfiguracion({ franja: { garantiaValor: 1.5 } }).franja.garantiaValor, 1);
});
