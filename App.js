import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Receipt, PlusCircle, History, LogOut } from 'lucide-react-native';
import { initDatabase } from './database/database';
import Facturacion from './screens/Facturacion';
import InventarioYClientes from './screens/InventarioYClientes';
import HistorialFacturas from './screens/HistorialFacturas';
import Login from './screens/Login'; // Importación de la nueva pantalla

export default function App() {
  const [dbCargada, setDbCargada] = useState(false);
  const [vendedorLogueado, setVendedorLogueado] = useState(null); // Estado del vendedor activo
  const [activeTab, setActiveTab] = useState('factura'); // 'factura', 'registro' o 'historial'

  // Estados globales compartidos para el flujo de edición segura
  const [facturaAEditar, setFacturaAEditar] = useState(null);

  useEffect(() => {
    try {
      initDatabase();
      setDbCargada(true);
    } catch (e) {
      console.error("Fallo inicializando la DB", e);
    }
  }, []);

  const activarEdicionDeFactura = (factura) => {
    setFacturaAEditar(factura);
    setActiveTab('factura'); // Redirigir al módulo de ventas en modo edición
  };

  const finalizarEdicionLimpiar = () => {
    setFacturaAEditar(null);
  };

  const cerrarSesion = () => {
    setVendedorLogueado(null);
    setFacturaAEditar(null);
    setActiveTab('factura');
  };

  if (!dbCargada) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingTexto}>Cargando Base de Datos Local...</Text>
      </View>
    );
  }

  // Si no hay sesión iniciada, forzar renderizado de la pantalla de Login
  if (!vendedorLogueado) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0f172a' }}>
        <StatusBar barStyle="light-content" />
        <Login onLoginSuccess={(vendedor) => setVendedorLogueado(vendedor)} />
      </View>
    );
  }

  return (
    <View style={styles.appContainer}>
      <StatusBar barStyle="light-content" />
      
      {/* Barra superior de Perfil / Logout */}
      <View style={styles.topSessionBar}>
        <Text style={styles.sessionTexto}>
          Vendedor: <Text style={styles.sessionNombre}>{vendedorLogueado.vend_nombre}</Text>
        </Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={cerrarSesion}>
          <LogOut color="#ef4444" size={16} />
          <Text style={styles.logoutTexto}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === 'factura' && (
          <Facturacion 
            facturaEdicion={facturaAEditar} 
            onLimpiarEdicion={finalizarEdicionLimpiar} 
            vendedorActivo={vendedorLogueado}
          />
        )}
        {activeTab === 'registro' && (
          <InventarioYClientes vendedorActivo={vendedorLogueado} />
        )}
        {activeTab === 'historial' && (
          <HistorialFacturas 
            onEditarFactura={activarEdicionDeFactura} 
            vendedorActivo={vendedorLogueado}
          />
        )}
      </View>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('factura')}>
          <Receipt color={activeTab === 'factura' ? '#3b82f6' : '#64748b'} size={22} />
          <Text style={[styles.navTexto, activeTab === 'factura' && styles.navTextoActive]}>Ventas</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('registro')}>
          <PlusCircle color={activeTab === 'registro' ? '#3b82f6' : '#64748b'} size={22} />
          <Text style={[styles.navTexto, activeTab === 'registro' && styles.navTextoActive]}>Registros</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('historial')}>
          <History color={activeTab === 'historial' ? '#3b82f6' : '#64748b'} size={22} />
          <Text style={[styles.navTexto, activeTab === 'historial' && styles.navTextoActive]}>Historial</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  appContainer: { flex: 1, backgroundColor: '#0f172a', paddingTop: 10 },
  loadingContainer: { flex: 1, backgroundColor: '#0f172a', justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingTexto: { color: '#94a3b8', fontSize: 15 },
  topSessionBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e293b', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#334155', marginTop: 25 },
  sessionTexto: { color: '#94a3b8', fontSize: 13 },
  sessionNombre: { color: '#3b82f6', fontWeight: 'bold' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#0f172a', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#ef4444' },
  logoutTexto: { color: '#ef4444', fontSize: 12, fontWeight: 'bold' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#020617', borderTopWidth: 1, borderTopColor: '#1e293b', paddingVertical: 10 },
  navBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navTexto: { color: '#64748b', fontSize: 11, fontWeight: '500' },
  navTextoActive: { color: '#3b82f6', fontWeight: 'bold' }
});