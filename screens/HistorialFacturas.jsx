import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert, Linking } from 'react-native';
import { Receipt, User, Calendar, ChevronDown, ChevronUp, Edit3, Send } from 'lucide-react-native';
import { db } from '../database/database';

export default function HistorialFacturas({ onEditarFactura }) {
  const [clientes, setClientes] = useState([]);
  const [clienteSel, setClienteSel] = useState(null);
  const [facturas, setFacturas] = useState([]);
  const [facturaExpandida, setFacturaExpandida] = useState(null);
  const [detallesFactura, setDetallesFactura] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const cargarClientes = () => {
    try {
      const lista = db.getAllSync('SELECT * FROM t_cliente');
      setClientes(lista);
    } catch (e) {
      console.error("Error cargando clientes del historial", e);
    }
  };

  const cargarFacturasDeCliente = (idCli) => {
    try {
      const listaFac = db.getAllSync('SELECT * FROM t_factura WHERE cli_id = ? ORDER BY fac_id DESC', [idCli]);
      setFacturas(listaFac);
      setFacturaExpandida(null);
      setDetallesFactura([]);
    } catch (e) {
      console.error("Error cargando comprobantes", e);
    }
  };

  const expandirDetalleFactura = (facId) => {
    if (facturaExpandida === facId) {
      setFacturaExpandida(null);
      return;
    }
    try {
      const detalles = db.getAllSync(`
        SELECT df.*, p.produc_nombre, p.produc_serie 
        FROM t_detalle_factura df
        JOIN t_productos p ON df.produc_id = p.produc_id
        WHERE df.fac_id = ?
      `, [facId]);
      
      setDetallesFactura(detalles);
      setFacturaExpandida(facId);
    } catch (e) {
      console.error(e);
    }
  };

  const alSeleccionarCliente = (cliente) => {
    setClienteSel(cliente);
    cargarFacturasDeCliente(cliente.cli_id);
  };

  // Función de parseo de texto y envío nativo a WhatsApp
  const enviarFacturaWhatsApp = (fac) => {
    if (!clienteSel) return;
    
    // Consultar el detalle de forma inmediata para armar el mensaje de texto
    let itemsTexto = "";
    try {
      const itemsDb = db.getAllSync(`
        SELECT df.*, p.produc_nombre FROM t_detalle_factura df 
        JOIN t_productos p ON df.produc_id = p.produc_id WHERE df.fac_id = ?
      `, [fac.fac_id]);
      
      itemsDb.forEach((item) => {
        itemsTexto += `• ${item.produc_nombre} x${parseInt(item.det_fac_cant)} -> $${item.det_fac_total.toFixed(2)}\n`;
      });
    } catch (err) {
      console.error(err);
    }

    const mensaje = `🧾 *COMPROBANTE DE VENTA ELECTRÓNICO*\n\n` +
                    `*N° Factura:* ${fac.fac_numero}\n` +
                    `*Fecha:* ${fac.fac_fecha}\n` +
                    `*Cliente:* ${clienteSel.cli_nombres}\n` +
                    `*Cédula/RUC:* ${clienteSel.cli_cedula}\n\n` +
                    `📦 *DETALLE DE ARTÍCULOS:*\n${itemsTexto}\n` +
                    `💵 *Subtotal:* $${fac.fac_subtotal.toFixed(2)}\n` +
                    `✨ *IVA (15%):* $${(fac.fac_total - fac.fac_subtotal).toFixed(2)}\n` +
                    `💰 *TOTAL NETO A PAGAR:* $${fac.fac_total.toFixed(2)}\n\n` +
                    `¡Gracias por su compra en FactuPro X! Chone, Manabí.`;

    // Limpiar el string para codificación URL válida en WhatsApp
    const url = `whatsapp://send?text=${encodeURIComponent(mensaje)}`;
    
    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert("Error", "La aplicación de WhatsApp no está instalada en este dispositivo.");
      }
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    cargarClientes();
    if (clienteSel) {
      cargarFacturasDeCliente(clienteSel.cli_id);
    }
    setRefreshing(false);
  };

  useEffect(() => {
    cargarClientes();
  }, []);

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}>
      <Text style={styles.tituloHeader}>Historial de Comprobantes</Text>
      <Text style={styles.subtituloHeader}>Visualiza, edita y comparte las facturas de tus compradores</Text>

      <Text style={styles.seccionLabel}>Selecciona un Cliente para Auditar:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollClientes}>
        {clientes.length === 0 ? (
          <Text style={styles.textVacio}>No hay clientes registrados en el sistema.</Text>
        ) : (
          clientes.map(c => (
            <TouchableOpacity 
              key={c.cli_id} 
              style={[styles.clienteBadge, clienteSel?.cli_id === c.cli_id && styles.clienteBadgeActive]} 
              onPress={() => alSeleccionarCliente(c)}
            >
              <User color={clienteSel?.cli_id === c.cli_id ? '#fff' : '#64748b'} size={14} />
              <Text style={[styles.badgeTexto, clienteSel?.cli_id === c.cli_id && styles.textWhite]}>{c.cli_nombres}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Text style={[styles.seccionLabel, { marginTop: 15 }]}>Facturas de Venta Emitidas:</Text>
      {!clienteSel ? (
        <View style={styles.avisoBox}><Text style={styles.avisoTexto}>Selecciona un cliente arriba para ver su historial completo.</Text></View>
      ) : facturas.length === 0 ? (
        <View style={styles.avisoBox}><Text style={styles.avisoTexto}>Este cliente aún no registra transacciones comerciales.</Text></View>
      ) : (
        facturas.map(fac => {
          const esExpandido = facturaExpandida === fac.fac_id;
          return (
            <View key={fac.fac_id} style={styles.facturaCard}>
              <TouchableOpacity style={styles.facturaCabeceraClick} onPress={() => expandirDetalleFactura(fac.fac_id)}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Receipt color="#3b82f6" size={16} />
                    <Text style={styles.numeroFactura}>{fac.fac_numero}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <Calendar color="#64748b" size={12} />
                    <Text style={styles.fechaFactura}>{fac.fac_fecha}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  <Text style={styles.totalFactura}>${fac.fac_total.toFixed(2)}</Text>
                  {esExpandido ? <ChevronUp color="#94a3b8" size={18} /> : <ChevronDown color="#94a3b8" size={18} />}
                </View>
              </TouchableOpacity>

              {esExpandido && (
                <View style={styles.desgloseContenedor}>
                  
                  {/* BARRA DE ACCIONES RAPIDAS (WHATSAPP Y EDITAR) */}
                  <View style={styles.barraAcciones}>
                    <TouchableOpacity style={[styles.accionBtn, { backgroundColor: '#25d366' }]} onPress={() => enviarFacturaWhatsApp(fac)}>
                      <Send color="#fff" size={14} />
                      <Text style={styles.accionBtnTexto}>Enviar WhatsApp</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.accionBtn, { backgroundColor: '#eab308' }]} onPress={() => onEditarFactura(fac)}>
                      <Edit3 color="#fff" size={14} />
                      <Text style={styles.accionBtnTexto}>Editar Factura</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.desgloseTitulo}>📋 Desglose de Artículos Adquiridos:</Text>
                  {detallesFactura.map((det, index) => (
                    <View key={index} style={styles.filaArticulo}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.nombreArticulo}>{det.produc_nombre}</Text>
                        <Text style={styles.serieArticulo}>S/N: {det.produc_serie || 'N/A'}</Text>
                      </View>
                      <Text style={styles.cantPrecioArticulo}>{parseInt(det.det_fac_cant)} x ${det.det_fac_precio_unitario.toFixed(2)}</Text>
                      <Text style={styles.totalArticulo}>${det.det_fac_total.toFixed(2)}</Text>
                    </View>
                  ))}

                  <View style={styles.resumenCaja}>
                    <View style={styles.resumenFila}><Text style={styles.resumenLbr}>Subtotal Gravado:</Text><Text style={styles.resumenVlr}>${fac.fac_subtotal.toFixed(2)}</Text></View>
                    <View style={styles.resumenFila}><Text style={styles.resumenLbr}>IVA Consolidado (15%):</Text><Text style={styles.resumenVlr}>${(fac.fac_total - fac.fac_subtotal).toFixed(2)}</Text></View>
                    <View style={[styles.resumenFila, { borderTopWidth: 1, borderColor: '#334155', paddingTop: 6, marginTop: 4 }]}><Text style={[styles.resumenLbr, {color: '#fff'}]}>Total Neto Liquidado:</Text><Text style={styles.resumenTotal}>${fac.fac_total.toFixed(2)}</Text></View>
                  </View>
                </View>
              )}
            </View>
          );
        })
      )}
      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20 },
  tituloHeader: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginTop: 15 },
  subtituloHeader: { fontSize: 13, color: '#64748b', marginBottom: 20, marginTop: 2 },
  seccionLabel: { fontSize: 13, color: '#3b82f6', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 10 },
  scrollClientes: { flexDirection: 'row', marginBottom: 10, paddingVertical: 4 },
  clienteBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1e293b', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#334155' },
  clienteBadgeActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  badgeTexto: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  textWhite: { color: '#fff' },
  textVacio: { color: '#475569', fontSize: 13, fontStyle: 'italic' },
  avisoBox: { backgroundColor: '#1e293b', padding: 20, borderRadius: 12, borderStyle: 'dashed', borderWidth: 1, borderColor: '#334155', alignItems: 'center', marginTop: 5 },
  avisoTexto: { color: '#64748b', fontSize: 13 },
  facturaCard: { backgroundColor: '#1e293b', borderRadius: 14, marginBottom: 8, borderWidth: 1, borderColor: '#334155', overflow: 'hidden' },
  facturaCabeceraClick: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  numeroFactura: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  fechaFactura: { color: '#64748b', fontSize: 12 },
  totalFactura: { color: '#10b981', fontWeight: 'bold', fontSize: 16 },
  
  desgloseContenedor: { backgroundColor: '#0f172a', padding: 14, borderTopWidth: 1, borderTopColor: '#334155' },
  barraAcciones: { flexDirection: 'row', gap: 8, marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#1e293b', paddingBottom: 12 },
  accionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  accionBtnTexto: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  desgloseTitulo: { color: '#94a3b8', fontSize: 12, fontWeight: 'bold', marginBottom: 10 },
  filaArticulo: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  nombreArticulo: { color: '#fff', fontSize: 13, fontWeight: '500' },
  serieArticulo: { color: '#475569', fontSize: 11, marginTop: 1 },
  cantPrecioArticulo: { color: '#64748b', fontSize: 12, marginRight: 15 },
  totalArticulo: { color: '#f8fafc', fontWeight: 'bold', fontSize: 13 },
  resumenCaja: { marginTop: 12, backgroundColor: '#1e293b', padding: 10, borderRadius: 10 },
  resumenFila: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  resumenLbr: { color: '#64748b', fontSize: 12 },
  resumenVlr: { color: '#fff', fontSize: 12 },
  resumenTotal: { color: '#3b82f6', fontWeight: 'bold', fontSize: 14 }
});