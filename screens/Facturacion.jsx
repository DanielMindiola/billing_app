import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Trash2, ShoppingCart, Save, RefreshCw, Plus, Minus, MapPin, ChevronDown, ChevronUp, Search, XCircle } from 'lucide-react-native';
import { db } from '../database/database'; 

export default function Facturacion({ facturaEdicion, onLimpiarEdicion }) {
  const [clientes, setClientes] = useState([]);
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [clienteSel, setClienteSel] = useState(null);
  const [vendedor, setVendedor] = useState(null);
  const [ivaConfig, setIvaConfig] = useState({ id: 1, valor: 0.15 });

  // Estados para Ubicación Geográfica en Modal
  const [mostrarUbicacionModal, setMostrarUbicacionModal] = useState(false);
  const [provincias, setProvincias] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [provinciaSel, setProvinciaSel] = useState(null);
  const [ciudadSel, setCiudadSel] = useState(null);

  // Estados para interactividad y búsqueda
  const [mostrarDropdownProv, setMostrarDropdownProv] = useState(false);
  const [busquedaCanton, setBusquedaCanton] = useState('');

  const cargarDatosDeDB = () => {
    try {
      const listaClientes = db.getAllSync('SELECT * FROM t_cliente');
      const listaProductos = db.getAllSync('SELECT * FROM t_productos');
      const ventasVendedor = db.getAllSync('SELECT * FROM t_vendedor LIMIT 1');
      const ventasIva = db.getAllSync('SELECT * FROM t_iva LIMIT 1');
      
      setClientes(listaClientes);
      setProductos(listaProductos);
      
      if (ventasVendedor.length > 0) setVendedor(ventasVendedor[0]);
      if (ventasIva.length > 0) setIvaConfig({ id: ventasIva[0].iva_id, valor: ventasIva[0].iva_valor });
    } catch (error) {
      console.error("Error al cargar datos de facturación:", error);
    }
  };

  // Detectar e inicializar el Modo Edición si se recibe una factura desde el historial
  useEffect(() => {
    cargarDatosDeDB();

    if (facturaEdicion) {
      try {
        // Corrección de búsqueda segura del cliente
        const clientesCoincidentes = db.getAllSync('SELECT * FROM t_cliente WHERE cli_id = ?', [facturaEdicion.cli_id]);
        if (clientesCoincidentes && clientesCoincidentes.length > 0) {
          setClienteSel(clientesCoincidentes[0]);
        }

        // Extraer los detalles de la factura y cargarlos al carrito devolviendo temporalmente el stock a la memoria de la app
        const detalles = db.getAllSync('SELECT df.*, p.produc_nombre, p.produc_serie, p.produc_cantidad FROM t_detalle_factura df JOIN t_productos p ON df.produc_id = p.produc_id WHERE df.fac_id = ?', [facturaEdicion.fac_id]);
        
        const itemsCarritoEdicion = detalles.map(d => ({
          produc_id: d.produc_id,
          produc_nombre: d.produc_nombre,
          produc_serie: d.produc_serie,
          produc_precio: d.det_fac_precio_unitario,
          // El stock disponible real es la suma del stock actual más lo comprometido en esta factura
          produc_cantidad: d.produc_cantidad + d.det_fac_cant, 
          cant: d.det_fac_cant
        }));
        
        setCarrito(itemsCarritoEdicion);
        Alert.alert("Modo Edición Activado", `Modificando la factura N°: ${facturaEdicion.fac_numero}. El stock ha sido respaldado.`);
      } catch (err) {
        console.error("Error al activar modo edición", err);
      }
    } else {
      setCarrito([]);
      setClienteSel(null);
    }
  }, [facturaEdicion]);

  const agregarAlCarrito = (producto) => {
    const existe = carrito.find(item => item.produc_id === producto.produc_id);
    
    // Obtener stock de referencia real (dinámico si estamos editando)
    let stockMaximo = producto.produc_cantidad;
    if (facturaEdicion && existe) {
      stockMaximo = existe.produc_cantidad;
    } else if (facturaEdicion) {
      const prodDb = db.getAllSync('SELECT produc_cantidad FROM t_productos WHERE produc_id = ?', [producto.produc_id])[0];
      if (prodDb) stockMaximo = prodDb.produc_cantidad;
    }

    if (existe) {
      if (existe.cant >= stockMaximo) return Alert.alert("Sin Stock", "No puedes exceder el inventario disponible.");
      setCarrito(carrito.map(item => 
        item.produc_id === producto.produc_id ? { ...item, cant: item.cant + 1 } : item
      ));
    } else {
      if (stockMaximo <= 0) return Alert.alert("Sin Stock", "Este producto no tiene unidades disponibles.");
      setCarrito([...carrito, { ...producto, cant: 1 }]);
    }
  };

  const disminuirDelCarrito = (productoId) => {
    const existe = carrito.find(item => item.produc_id === productoId);
    if (!existe) return;
    
    if (existe.cant === 1) {
      setCarrito(carrito.filter(item => item.produc_id !== productoId));
    } else {
      setCarrito(carrito.map(item =>
        item.produc_id === productoId ? { ...item, cant: item.cant - 1 } : item
      ));
    }
  };

  const quitarDelCarrito = (id) => {
    setCarrito(carrito.filter(item => item.produc_id !== id));
  };

  const cancelarEdicionManual = () => {
    onLimpiarEdicion();
    setCarrito([]);
    setClienteSel(null);
    cargarDatosDeDB();
    Alert.alert("Edición Cancelada", "Los cambios no se guardaron y el inventario quedó intacto.");
  };

  const subtotal = carrito.reduce((sum, item) => sum + (item.produc_precio * item.cant), 0);
  const totalIva = subtotal * ivaConfig.valor;
  const totalNeto = subtotal + totalIva;

  const verificarUbicacionVenta = () => {
    if (!clienteSel) return Alert.alert("Falta Cliente", "Selecciona un cliente para emitir el comprobante.");
    if (carrito.length === 0) return Alert.alert("Carrito Vacío", "Añade al menos un producto.");
    
    try {
      const listaProvincias = db.getAllSync('SELECT * FROM t_provincia');
      setProvincias(listaProvincias);
      setProvinciaSel(null);
      setCiudades([]);
      setCiudadSel(null);
      setMostrarDropdownProv(false);
      setBusquedaCanton('');
      setMostrarUbicacionModal(true);
    } catch (e) {
      Alert.alert("Error", "No se pudieron cargar las provincias territoriales.");
    }
  };

  const seleccionarProvinciaCascada = (prov) => {
    setProvinciaSel(prov);
    setCiudadSel(null);
    setBusquedaCanton('');
    setMostrarDropdownProv(false);
    try {
      const listaCiudades = db.getAllSync('SELECT * FROM t_ciudad WHERE prov_id = ?', [prov.prov_id]);
      setCiudades(listaCiudades);
    } catch (e) {
      console.error(e);
    }
  };

  const obtenerCantonesFiltrados = () => {
    if (!ciudades) return [];
    if (!busquedaCanton) return ciudades;
    const termino = busquedaCanton.toLowerCase().trim();
    const filtrados = ciudades.filter(c => c.ciud_nombre && c.ciud_nombre.toLowerCase().includes(termino));
    return filtrados.sort((a, b) => {
      const aEmpieza = a.ciud_nombre.toLowerCase().startsWith(termino);
      const bEmpieza = b.ciud_nombre.toLowerCase().startsWith(termino);
      if (aEmpieza && !bEmpieza) return -1;
      if (!aEmpieza && bEmpieza) return 1;
      return a.ciud_nombre.localeCompare(b.ciud_nombre);
    });
  };

  const registrarVentaFactura = () => {
    if (!ciudadSel) return Alert.alert("Falta Ubicación", "Debes seleccionar la ciudad/cantón de destino.");
    
    try {
      if (facturaEdicion) {
        // === MODO EDICIÓN REVERSION SEGURA DE STOCK ===
        const detallesViejos = db.getAllSync('SELECT * FROM t_detalle_factura WHERE fac_id = ?', [facturaEdicion.fac_id]);
        for (let viejo of detallesViejos) {
          db.runSync('UPDATE t_productos SET produc_cantidad = produc_cantidad + ? WHERE produc_id = ?', [viejo.det_fac_cant, viejo.produc_id]);
        }

        db.runSync('DELETE FROM t_detalle_factura WHERE fac_id = ?', [facturaEdicion.fac_id]);

        db.runSync(
          `UPDATE t_factura SET cli_id = ?, fac_subtotal = ?, fac_total = ? WHERE fac_id = ?`,
          [clienteSel.cli_id, subtotal, totalNeto, facturaEdicion.fac_id]
        );

        for (let item of carrito) {
          db.runSync(
            `INSERT INTO t_detalle_factura (fac_id, produc_id, det_fac_cant, det_fac_precio_unitario, det_fac_total) VALUES (?, ?, ?, ?, ?);`,
            [facturaEdicion.fac_id, item.produc_id, item.cant, item.produc_precio, item.cant * item.produc_precio]
          );

          db.runSync(
            `UPDATE t_productos SET produc_cantidad = produc_cantidad - ? WHERE produc_id = ?;`,
            [item.cant, item.produc_id]
          );
        }

        Alert.alert("Factura Actualizada", `Comprobante ${facturaEdicion.fac_numero} guardado con éxito.`);
        onLimpiarEdicion();

      } else {
        // === MODO CREACIÓN NUEVA FACTURA NORMAL ===
        const fac_numero = `001-001-${Math.floor(100000 + Math.random() * 900000)}`;
        const fac_fecha = new Date().toISOString().split('T')[0];

        const queryCabecera = db.runSync(
          `INSERT INTO t_factura (fac_numero, fac_fecha, cli_id, vend_id, fac_subtotal, iva_id, fac_descuento, fac_total) VALUES (?, ?, ?, ?, ?, ?, 0, ?);`,
          [fac_numero, fac_fecha, clienteSel.cli_id, vendedor?.vend_id || 1, subtotal, ivaConfig.id, totalNeto]
        );
        const lastIdFactura = queryCabecera.lastInsertRowId;

        for (let item of carrito) {
          db.runSync(
            `INSERT INTO t_detalle_factura (fac_id, produc_id, det_fac_cant, det_fac_precio_unitario, det_fac_total) VALUES (?, ?, ?, ?, ?);`,
            [lastIdFactura, item.produc_id, item.cant, item.produc_precio, item.cant * item.produc_precio]
          );

          db.runSync(
            `UPDATE t_productos SET produc_cantidad = produc_cantidad - ? WHERE produc_id = ?;`,
            [item.cant, item.produc_id]
          );
        }
        Alert.alert("Factura Procesada", `Comprobante ${fac_numero} guardado con éxito en ${ciudadSel.ciud_nombre}.`);
      }

      setMostrarUbicacionModal(false);
      setCarrito([]);
      setClienteSel(null);
      cargarDatosDeDB(); 
    } catch (error) {
      Alert.alert("Error Crítico", error.message);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.titulo}>
          {facturaEdicion ? "Editando Comprobante" : "Facturación Profesional"}
        </Text>
        {facturaEdicion ? (
          <TouchableOpacity style={styles.btnCancelarEdicion} onPress={cancelarEdicionManual}>
            <XCircle color="#ef4444" size={18} />
            <Text style={styles.btnCancelarTexto}>Salir</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.btnSync} onPress={cargarDatosDeDB}>
            <RefreshCw color="#3b82f6" size={18} />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.vendedorTag}>👤 Factura el Vendedor: <Text style={{color: '#fff'}}>{vendedor?.vend_nombre || 'General'}</Text></Text>

      {/* CLIENTES */}
      <Text style={styles.sublabel}>1. Seleccionar Cliente Beneficiario:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollHorizontal}>
        {clientes.length === 0 ? <Text style={styles.textVacio}>No hay clientes. Ve a la pestaña Registro.</Text> : 
          clientes.map(c => (
            <TouchableOpacity key={c.cli_id} style={[styles.clienteCard, clienteSel?.cli_id === c.cli_id && styles.activeCard]} onPress={() => setClienteSel(c)}>
              <Text style={styles.cardNombre}>{c.cli_nombres}</Text>
              <Text style={styles.cardCedula}>CI: {c.cli_cedula}</Text>
            </TouchableOpacity>
          ))
        }
      </ScrollView>

      {/* PRODUCTOS */}
      <Text style={styles.sublabel}>2. Productos Disponibles en Inventario:</Text>
      {productos.length === 0 ? <Text style={styles.textVacio}>Inventario vacío. Registra productos primero.</Text> :
        productos.map(p => (
          <TouchableOpacity key={p.produc_id} style={styles.prodCard} onPress={() => agregarAlCarrito(p)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.prodNombre}>{p.produc_nombre}</Text>
              <Text style={styles.prodStock}>Disponibles: {p.produc_cantidad} u.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={styles.prodPrecio}>${p.produc_precio.toFixed(2)}</Text>
              <View style={styles.badgePlus}><Plus color="#fff" size={14} /></View>
            </View>
          </TouchableOpacity>
        ))
      }

      {/* ITEMS DEL DETALLE */}
      <Text style={[styles.sublabel, { marginTop: 20 }]}>3. Detalle de Factura Electrónica:</Text>
      {carrito.length === 0 ? (
        <View style={styles.carritoVacioBox}>
          <ShoppingCart color="#475569" size={32} />
          <Text style={styles.carritoVacioTexto}>Ningún artículo seleccionado</Text>
        </View>
      ) : (
        carrito.map(item => (
          <View key={item.produc_id} style={styles.itemDetalleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.detalleNombre}>{item.produc_nombre}</Text>
              <Text style={styles.detalleCant}>Cant: {item.cant} x ${item.produc_precio.toFixed(2)}</Text>
            </View>
            <Text style={styles.detalleTotal}>${(item.cant * item.produc_precio).toFixed(2)}</Text>
            
            <View style={styles.controlesContenedor}>
              <TouchableOpacity style={styles.controlBtn} onPress={() => disminuirDelCarrito(item.produc_id)}>
                <Minus color="#fff" size={12} />
              </TouchableOpacity>
              <Text style={styles.controlTexto}>{item.cant}</Text>
              <TouchableOpacity style={styles.controlBtn} onPress={() => agregarAlCarrito(item)}>
                <Plus color="#fff" size={12} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.btnBorrar} onPress={() => quitarDelCarrito(item.produc_id)}>
              <Trash2 color="#ef4444" size={16} />
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* CUADRO DE TOTALES */}
      <View style={styles.totalesCard}>
        <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal:</Text><Text style={styles.totalVal}>${subtotal.toFixed(2)}</Text></View>
        <View style={styles.totalRow}><Text style={styles.totalLabel}>IVA (15%):</Text><Text style={styles.totalVal}>${totalIva.toFixed(2)}</Text></View>
        <View style={[styles.totalRow, styles.borderTop]}><Text style={styles.netoLabel}>TOTAL A PAGAR:</Text><Text style={styles.netoVal}>${totalNeto.toFixed(2)}</Text></View>
      </View>

      <TouchableOpacity style={styles.btnEmitir} onPress={verificarUbicacionVenta}>
        <Save color="#fff" size={20} />
        <Text style={styles.btnEmitirTexto}>
          {facturaEdicion ? "Guardar Cambios Factura" : "Procesar y Guardar Venta"}
        </Text>
      </TouchableOpacity>

      {/* MODAL CASCADA DE UBICACIÓN */}
      <Modal visible={mostrarUbicacionModal} animationType="slide" transparent={true}>
        <View style={styles.modalFondo}>
          <View style={styles.modalContenedor}>
            <View style={styles.modalHeader}>
              <MapPin color="#3b82f6" size={20} />
              <Text style={styles.modalTitulo}>Ubicación Geográfica de Factura</Text>
            </View>

            <Text style={styles.modalSublabel}>Provincia:</Text>
            <TouchableOpacity style={styles.dropdownSelector} onPress={() => setMostrarDropdownProv(!mostrarDropdownProv)}>
              <Text style={styles.dropdownSelectorTexto}>{provinciaSel ? provinciaSel.prov_nombres : "Selecciona una provincia..."}</Text>
              {mostrarDropdownProv ? <ChevronUp color="#94a3b8" size={18} /> : <ChevronDown color="#94a3b8" size={18} />}
            </TouchableOpacity>

            {mostrarDropdownProv && (
              <View style={styles.dropdownListaContenedor}>
                <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 160 }}>
                  {provincias.map(p => (
                    <TouchableOpacity key={p.prov_id} style={[styles.dropdownItem, provinciaSel?.prov_id === p.prov_id && styles.dropdownItemActive]} onPress={() => seleccionarProvinciaCascada(p)}>
                      <Text style={[styles.dropdownItemTexto, provinciaSel?.prov_id === p.prov_id && styles.textWhite]}>{p.prov_nombres}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <Text style={[styles.modalSublabel, { marginTop: 12 }]}>Cantón / Ciudad:</Text>
            {provinciaSel ? (
              <View style={{ flexShrink: 1 }}>
                <View style={styles.buscadorContenedor}>
                  <Search color="#64748b" size={16} style={{ marginRight: 8 }} />
                  <TextInput style={styles.buscadorInput} placeholder="Escribe iniciales para buscar cantón..." placeholderTextColor="#475569" value={busquedaCanton} onChangeText={setBusquedaCanton} autoCapitalize="none" />
                </View>
                <ScrollView nestedScrollEnabled={true} style={{ maxHeight: 160, marginBottom: 20 }}>
                  {obtenerCantonesFiltrados().map(c => (
                    <TouchableOpacity key={c.ciud_id} style={[styles.ciudadFila, ciudadSel?.ciud_id === c.ciud_id && styles.ciudadFilaActive]} onPress={() => setCiudadSel(c)}>
                      <Text style={[styles.ciudadFilaTexto, ciudadSel?.ciud_id === c.ciud_id && styles.textWhite]}>📍 Cantón {c.ciud_nombre}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : (
              <View style={styles.bloqueBloqueado}><Text style={styles.textBloqueado}>Elige una provincia arriba primero</Text></View>
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 5 }}>
              <TouchableOpacity style={[styles.btnModal, { backgroundColor: '#1e293b' }]} onPress={() => setMostrarUbicacionModal(false)}>
                <Text style={styles.btnModalTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnModal, { backgroundColor: '#10b981', flex: 1 }]} onPress={registrarVentaFactura}>
                <Text style={styles.btnModalTexto}>Finalizar Factura</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, marginBottom: 5 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  btnSync: { padding: 8, backgroundColor: '#1e293b', borderRadius: 10 },
  btnCancelarEdicion: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  btnCancelarTexto: { color: '#ef4444', fontWeight: 'bold', fontSize: 13 },
  vendedorTag: { color: '#94a3b8', fontSize: 13, marginBottom: 15 },
  sublabel: { fontSize: 13, color: '#3b82f6', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 10, marginTop: 10 },
  scrollHorizontal: { flexDirection: 'row', marginBottom: 15 },
  clienteCard: { backgroundColor: '#1e293b', padding: 12, borderRadius: 12, marginRight: 10, borderWidth: 1, borderColor: '#334155', minWidth: 130 },
  activeCard: { borderColor: '#3b82f6', backgroundColor: '#1e3a8a' },
  cardNombre: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  cardCedula: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  textVacio: { color: '#475569', fontSize: 13, marginBottom: 10, fontStyle: 'italic', paddingLeft: 5 },
  prodCard: { backgroundColor: '#1e293b', padding: 14, borderRadius: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  prodNombre: { color: '#fff', fontWeight: '600' },
  prodStock: { color: '#64748b', fontSize: 12, marginTop: 2 },
  prodPrecio: { color: '#10b981', fontWeight: 'bold', fontSize: 16 },
  badgePlus: { backgroundColor: '#3b82f6', padding: 6, borderRadius: 8 },
  carritoVacioBox: { alignItems: 'center', padding: 20, backgroundColor: '#1e293b', borderRadius: 12, borderStyle: 'dashed', borderWidth: 1, borderColor: '#334155', marginVertical: 10 },
  carritoVacioTexto: { color: '#475569', fontSize: 13, marginTop: 5 },
  itemDetalleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', padding: 12, borderRadius: 12, marginBottom: 6 },
  detalleNombre: { color: '#fff', fontWeight: '500' },
  detalleCant: { color: '#64748b', fontSize: 12 },
  detalleTotal: { color: '#10b981', fontWeight: 'bold', marginRight: 10 },
  controlesContenedor: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f172a', borderRadius: 8, padding: 3, marginRight: 10 },
  controlBtn: { backgroundColor: '#334155', padding: 6, borderRadius: 6 },
  controlTexto: { color: '#fff', marginHorizontal: 8, fontSize: 13, fontWeight: 'bold' },
  btnBorrar: { padding: 4 },
  totalesCard: { backgroundColor: '#020617', padding: 16, borderRadius: 16, marginTop: 20, borderWidth: 1, borderColor: '#1e293b' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 3 },
  totalLabel: { color: '#64748b' },
  totalVal: { color: '#fff' },
  borderTop: { borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 8, marginTop: 6 },
  netoLabel: { color: '#fff', fontWeight: 'bold' },
  netoVal: { color: '#3b82f6', fontWeight: 'bold', fontSize: 18 },
  btnEmitir: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 50 },
  btnEmitirTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  textWhite: { color: '#fff' },
  modalFondo: { flex: 1, backgroundColor: 'rgba(2,6,23,0.85)', justifyContent: 'center', padding: 20 },
  modalContenedor: { backgroundColor: '#1e293b', padding: 22, borderRadius: 20, borderWidth: 1, borderColor: '#334155', maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 15 },
  modalTitulo: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  modalSublabel: { color: '#94a3b8', fontSize: 12, marginBottom: 6, fontWeight: 'bold', textTransform: 'uppercase' },
  dropdownSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0f172a', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 5 },
  dropdownSelectorTexto: { color: '#fff', fontSize: 14 },
  dropdownListaContenedor: { backgroundColor: '#0f172a', borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 10, overflow: 'hidden' },
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  dropdownItemActive: { backgroundColor: '#3b82f6' },
  dropdownItemTexto: { color: '#94a3b8', fontSize: 14 },
  buscadorContenedor: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f172a', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#334155', marginBottom: 10, height: 42 },
  buscadorInput: { flex: 1, color: '#fff', fontSize: 14, paddingVertical: 8 },
  ciudadFila: { padding: 12, backgroundColor: '#0f172a', marginBottom: 6, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
  ciudadFilaActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  ciudadFilaTexto: { color: '#94a3b8', fontSize: 14 },
  bloqueBloqueado: { backgroundColor: '#0f172a', padding: 25, borderRadius: 10, alignItems: 'center', marginBottom: 20, borderStyle: 'dashed', borderWidth: 1, borderColor: '#334155' },
  textBloqueado: { color: '#475569', fontSize: 13, fontStyle: 'italic' },
  btnModal: { padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnModalTexto: { color: '#fff', fontWeight: 'bold', fontSize: 14 }
});