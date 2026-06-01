import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Plus, Users, Package, Truck, MapPin } from 'lucide-react-native';
import { db } from '../database/database';

export default function InventarioYClientes() {
  const [seccion, setSeccion] = useState('productos'); // 'productos', 'clientes' o 'proveedores'

  // Listas Territoriales de la Base de Datos
  const [provincias, setProvincias] = useState([]);
  const [cantonesCli, setCantonesCli] = useState([]);
  const [cantonesProvee, setCantonesProvee] = useState([]);

  // Lista de proveedores registrados (para el formulario de productos)
  const [listaProveedores, setListaProveedores] = useState([]);

  // Listas de visualización para la parte inferior de cada sección
  const [tablaProductos, setTablaProductos] = useState([]);
  const [tablaClientes, setTablaClientes] = useState([]);

  // Formulario Producto
  const [nombreProd, setNombreProd] = useState('');
  const [serieProd, setSerieProd] = useState('');
  const [precioProd, setPrecioProd] = useState('');
  const [cantidadProd, setCantidadProd] = useState('');
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState(null);

  // Formulario Cliente
  const [cedulaCli, setCedulaCli] = useState('');
  const [nombreCli, setNombreCli] = useState('');
  const [correoCli, setCorreoCli] = useState('');
  const [direccionCli, setDireccionCli] = useState('');
  const [provinciaCliSel, setProvinciaCliSel] = useState(null);
  const [cantonCliSel, setCantonCliSel] = useState(null);

  // Formulario Proveedor
  const [codigoProvee, setCodigoProvee] = useState('');
  const [nombreProvee, setNombreProvee] = useState('');
  const [telefonoProvee, setTelefonoProvee] = useState('');
  const [direccionProvee, setDireccionProvee] = useState('');
  const [provinciaProveeSel, setProvinciaProveeSel] = useState(null);
  const [cantonProveeSel, setCantonProveeSel] = useState(null);

  // Cargar catálogos territoriales y proveedores al iniciar o cambiar de sección
  useEffect(() => {
    cargarProvincias();
    cargarProveedores();
    cargarTablaProductos();
    cargarTablaClientes();
  }, [seccion]);

  // Cargar cantones para Clientes en cascada
  useEffect(() => {
    if (provinciaCliSel) {
      try {
        const data = db.getAllSync('SELECT * FROM t_ciudad WHERE prov_id = ? ORDER BY ciud_nombre ASC', [provinciaCliSel]);
        setCantonesCli(data);
        setCantonCliSel(data.length > 0 ? data[0].ciud_id : null);
      } catch (e) {
        console.error("Error al cargar cantones de clientes:", e.message);
      }
    } else {
      setCantonesCli([]);
      setCantonCliSel(null);
    }
  }, [provinciaCliSel]);

  // Cargar cantones para Proveedores en cascada
  useEffect(() => {
    if (provinciaProveeSel) {
      try {
        const data = db.getAllSync('SELECT * FROM t_ciudad WHERE prov_id = ? ORDER BY ciud_nombre ASC', [provinciaProveeSel]);
        setCantonesProvee(data);
        setCantonProveeSel(data.length > 0 ? data[0].ciud_id : null);
      } catch (e) {
        console.error("Error al cargar cantones de proveedores:", e.message);
      }
    } else {
      setCantonesProvee([]);
      setCantonProveeSel(null);
    }
  }, [provinciaProveeSel]);

  const cargarProvincias = () => {
    try {
      const data = db.getAllSync('SELECT * FROM t_provincia ORDER BY prov_nombres ASC');
      setProvincias(data);
      
      // Inicializar con la primera si no hay selecciones previas
      if (data.length > 0) {
        if (!provinciaCliSel) setProvinciaCliSel(data[0].prov_id);
        if (!provinciaProveeSel) setProvinciaProveeSel(data[0].prov_id);
      }
    } catch (e) {
      console.error("Error al cargar provincias:", e.message);
    }
  };

  const cargarProveedores = () => {
    try {
      const data = db.getAllSync('SELECT * FROM t_proveedor');
      setListaProveedores(data);
      if (data.length > 0 && !proveedorSeleccionado) {
        setProveedorSeleccionado(data[0].provee_id);
      }
    } catch (e) {
      console.error("Error al cargar proveedores:", e.message);
    }
  };

  const cargarTablaProductos = () => {
    try {
      const data = db.getAllSync(`
        SELECT p.*, prov.provee_nombre 
        FROM t_productos p
        LEFT JOIN t_proveedor prov ON p.provee_id = prov.provee_id
        ORDER BY p.produc_nombre ASC
      `);
      setTablaProductos(data);
    } catch (e) {
      console.error("Error al cargar listado de productos:", e.message);
    }
  };

  const cargarTablaClientes = () => {
    try {
      const data = db.getAllSync(`
        SELECT c.*, ciu.ciud_nombre, pr.prov_nombres 
        FROM t_cliente c
        LEFT JOIN t_ciudad ciu ON c.ciud_id = ciu.ciud_id
        LEFT JOIN t_provincia pr ON c.prov_id = pr.prov_id
        ORDER BY c.cli_nombres ASC
      `);
      setTablaClientes(data);
    } catch (e) {
      console.error("Error al cargar listado de clientes:", e.message);
    }
  };

  const guardarProducto = () => {
    if (!nombreProd || !precioProd || !cantidadProd) {
      return Alert.alert("Campos vacíos", "Llena los campos obligatorios.");
    }
    if (!proveedorSeleccionado) {
      return Alert.alert("Falta Proveedor", "Debes registrar al menos un proveedor antes de ingresar un producto.");
    }
    try {
      db.runSync(
        `INSERT INTO t_productos (produc_serie, produc_nombre, produc_cantidad, produc_precio, provee_id) VALUES (?, ?, ?, ?, ?);`,
        [serieProd, nombreProd, parseFloat(cantidadProd), parseFloat(precioProd), parseInt(proveedorSeleccionado)]
      );
      Alert.alert("Éxito", "Producto ingresado al inventario.");
      setNombreProd(''); setSerieProd(''); setPrecioProd(''); setCantidadProd('');
      cargarTablaProductos();
    } catch (e) { Alert.alert("Error", e.message); }
  };

  const guardarCliente = () => {
    if (!cedulaCli || !nombreCli) return Alert.alert("Campos vacíos", "Cédula y Nombre son obligatorios.");
    if (!provinciaCliSel || !cantonCliSel) return Alert.alert("Campos vacíos", "Por favor selecciona Provincia y Cantón.");
    
    try {
      db.runSync(
        `INSERT INTO t_cliente (cli_cedula, cli_nombres, cli_correo, cli_direccion, ciud_id, prov_id) VALUES (?, ?, ?, ?, ?, ?);`,
        [cedulaCli, nombreCli, correoCli, direccionCli, parseInt(cantonCliSel), parseInt(provinciaCliSel)]
      );
      Alert.alert("Éxito", "Cliente registrado con éxito.");
      setCedulaCli(''); setNombreCli(''); setCorreoCli(''); setDireccionCli('');
      cargarTablaClientes();
    } catch (e) { Alert.alert("Error", e.message); }
  };

  const guardarProveedor = () => {
    if (!codigoProvee || !nombreProvee) return Alert.alert("Campos vacíos", "Código y Nombre de Empresa son obligatorios.");
    if (!cantonProveeSel) return Alert.alert("Campos vacíos", "Por favor selecciona la Provincia y el Cantón correspondiente.");
    
    try {
      db.runSync(
        `INSERT INTO t_proveedor (provee_codigo, provee_nombre, provee_telefono, provee_direccion, ciud_id) VALUES (?, ?, ?, ?, ?);`,
        [codigoProvee, nombreProvee, telefonoProvee, direccionProvee, parseInt(cantonProveeSel)]
      );
      Alert.alert("Éxito", "Proveedor registrado de manera exitosa.");
      setCodigoProvee(''); setNombreProvee(''); setTelefonoProvee(''); setDireccionProvee('');
      cargarProveedores();
    } catch (e) { Alert.alert("Error", e.message); }
  };

  return (
    <ScrollView style={styles.container}>
      
      {/* Contenedor de pestañas dinámico */}
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tabBtn, seccion === 'productos' && styles.tabActive]} 
          onPress={() => setSeccion('productos')}
        >
          <Package color={seccion === 'productos' ? '#fff' : '#64748b'} size={16} />
          <Text style={[styles.tabTexto, seccion === 'productos' && styles.textWhite]}>Productos</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tabBtn, seccion === 'clientes' && styles.tabActive]} 
          onPress={() => setSeccion('clientes')}
        >
          <Users color={seccion === 'clientes' ? '#fff' : '#64748b'} size={16} />
          <Text style={[styles.tabTexto, seccion === 'clientes' && styles.textWhite]}>Clientes</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabBtn, seccion === 'proveedores' && styles.tabActive]} 
          onPress={() => setSeccion('proveedores')}
        >
          <Truck color={seccion === 'proveedores' ? '#fff' : '#64748b'} size={16} />
          <Text style={[styles.tabTexto, seccion === 'proveedores' && styles.textWhite]}>Proveedores</Text>
        </TouchableOpacity>
      </View>

      {/* RENDERIZADO DE SECCIONES */}
      {seccion === 'productos' && (
        <View>
          <View style={styles.formCard}>
            <Text style={styles.formTitulo}>Registro de Inventario</Text>
            <TextInput style={styles.input} placeholder="Código de Serie (Ej: 0045)" placeholderTextColor="#64748b" value={serieProd} onChangeText={setSerieProd} />
            <TextInput style={styles.input} placeholder="Nombre del Producto" placeholderTextColor="#64748b" value={nombreProd} onChangeText={setNombreProd} />
            <TextInput style={styles.input} placeholder="Cantidad Inicial (Stock)" keyboardType="numeric" placeholderTextColor="#64748b" value={cantidadProd} onChangeText={setCantidadProd} />
            <TextInput style={styles.input} placeholder="Precio de Venta ($)" keyboardType="numeric" placeholderTextColor="#64748b" value={precioProd} onChangeText={setPrecioProd} />
            
            <Text style={styles.labelSelector}>Asignar Distribuidor / Proveedor:</Text>
            {listaProveedores.length === 0 ? (
              <Text style={styles.avisoVacio}>⚠️ No hay proveedores registrados. Ve a la pestaña Proveedores primero.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
                {listaProveedores.map((prov) => (
                  <TouchableOpacity
                    key={prov.provee_id}
                    style={[styles.geoBadge, proveedorSeleccionado === prov.provee_id && styles.badgeActiveGreen]}
                    onPress={() => setProveedorSeleccionado(prov.provee_id)}
                  >
                    <Text style={[styles.geoBadgeText, proveedorSeleccionado === prov.provee_id && styles.textWhite]}>
                      {prov.provee_nombre}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity style={styles.btnGuardar} onPress={guardarProducto}>
              <Plus color="#fff" size={20} />
              <Text style={styles.btnTexto}>Añadir al Stock</Text>
            </TouchableOpacity>
          </View>

          {/* LISTADO DE INVENTARIO */}
          <Text style={styles.seccionSubtitulo}>Productos en Existencia</Text>
          {tablaProductos.length === 0 ? (
            <Text style={styles.tablaVaciaText}>No hay productos registrados en el inventario.</Text>
          ) : (
            tablaProductos.map((item) => (
              <View key={item.produc_id} style={styles.dataRowCard}>
                <View style={styles.rowHeader}>
                  <Text style={styles.rowTitle}>{item.produc_nombre}</Text>
                  <Text style={styles.rowBadgePrice}>${parseFloat(item.produc_precio).toFixed(2)}</Text>
                </View>
                <Text style={styles.rowDetailText}>Serie: {item.produc_serie || 'N/A'}  |  Stock: <Text style={{ color: item.produc_cantidad > 0 ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>{item.produc_cantidad}</Text></Text>
                <Text style={styles.rowDetailTextSub}>Proveedor: {item.provee_nombre || 'No asignado'}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {seccion === 'clientes' && (
        <View>
          <View style={styles.formCard}>
            <Text style={styles.formTitulo}>Datos Personales del Cliente</Text>
            <TextInput style={styles.input} placeholder="Cédula / RUC" keyboardType="numeric" placeholderTextColor="#64748b" value={cedulaCli} onChangeText={setCedulaCli} />
            <TextInput style={styles.input} placeholder="Nombres Completos" placeholderTextColor="#64748b" value={nombreCli} onChangeText={setNombreCli} />
            <TextInput style={styles.input} placeholder="Correo Electrónico" keyboardType="email-address" placeholderTextColor="#64748b" value={correoCli} onChangeText={setCorreoCli} />
            <TextInput style={styles.input} placeholder="Dirección Específica (Calle, Barrio, N°)" placeholderTextColor="#64748b" value={direccionCli} onChangeText={setDireccionCli} />
            
            {/* UBICACIÓN TERRITORIAL EN CASCADA */}
            <Text style={styles.labelSelector}><MapPin size={13} color="#94a3b8" /> 1. Seleccione Provincia:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
              {provincias.map((p) => (
                <TouchableOpacity
                  key={p.prov_id}
                  style={[styles.geoBadge, provinciaCliSel === p.prov_id && styles.badgeActiveBlue]}
                  onPress={() => setProvinciaCliSel(p.prov_id)}
                >
                  <Text style={[styles.geoBadgeText, provinciaCliSel === p.prov_id && styles.textWhite]}>{p.prov_nombres}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.labelSelector}><MapPin size={13} color="#94a3b8" /> 2. Seleccione Cantón:</Text>
            {cantonesCli.length === 0 ? (
              <Text style={styles.avisoVacio}>Elija una provincia para ver sus cantones.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
                {cantonesCli.map((c) => (
                  <TouchableOpacity
                    key={c.ciud_id}
                    style={[styles.geoBadge, cantonCliSel === c.ciud_id && styles.badgeActiveBlue]}
                    onPress={() => setCantonCliSel(c.ciud_id)}
                  >
                    <Text style={[styles.geoBadgeText, cantonCliSel === c.ciud_id && styles.textWhite]}>{c.ciud_nombre}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            
            <TouchableOpacity style={styles.btnGuardar} onPress={guardarCliente}>
              <Plus color="#fff" size={20} />
              <Text style={styles.btnTexto}>Registrar Cliente</Text>
            </TouchableOpacity>
          </View>

          {/* LISTADO DE CLIENTES */}
          <Text style={styles.seccionSubtitulo}>Clientes Registrados</Text>
          {tablaClientes.length === 0 ? (
            <Text style={styles.tablaVaciaText}>No existen clientes en los registros actuales.</Text>
          ) : (
            tablaClientes.map((item) => (
              <View key={item.cli_id} style={styles.dataRowCard}>
                <View style={styles.rowHeader}>
                  <Text style={styles.rowTitle}>{item.cli_nombres}</Text>
                  <Text style={styles.rowBadgeCedula}>{item.cli_cedula}</Text>
                </View>
                <Text style={styles.rowDetailText}>Email: {item.cli_correo || 'Sin correo'}</Text>
                <Text style={styles.rowDetailTextSub}>Ubicación: {item.cli_direccion} ({item.ciud_nombre}, {item.prov_nombres})</Text>
              </View>
            ))
          )}
        </View>
      )}

      {seccion === 'proveedores' && (
        <View>
          <View style={styles.formCard}>
            <Text style={styles.formTitulo}>Registro de Proveedor / Distribuidor</Text>
            <TextInput style={styles.input} placeholder="Código del Proveedor (Ej: PR01)" placeholderTextColor="#64748b" value={codigoProvee} onChangeText={setCodigoProvee} />
            <TextInput style={styles.input} placeholder="Nombre Comercial de la Empresa" placeholderTextColor="#64748b" value={nombreProvee} onChangeText={setNombreProvee} />
            <TextInput style={styles.input} placeholder="Teléfono de Contacto" keyboardType="phone-pad" placeholderTextColor="#64748b" value={telefonoProvee} onChangeText={setTelefonoProvee} />
            <TextInput style={styles.input} placeholder="Dirección Operativa Principal" placeholderTextColor="#64748b" value={direccionProvee} onChangeText={setDireccionProvee} />
            
            {/* UBICACIÓN TERRITORIAL EN CASCADA */}
            <Text style={styles.labelSelector}><MapPin size={13} color="#94a3b8" /> 1. Seleccione Provincia:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
              {provincias.map((p) => (
                <TouchableOpacity
                  key={p.prov_id}
                  style={[styles.geoBadge, provinciaProveeSel === p.prov_id && styles.badgeActiveBlue]}
                  onPress={() => setProvinciaProveeSel(p.prov_id)}
                >
                  <Text style={[styles.geoBadgeText, provinciaProveeSel === p.prov_id && styles.textWhite]}>{p.prov_nombres}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

          <Text style={styles.labelSelector}><MapPin size={13} color="#94a3b8" /> 2. Seleccione Cantón:</Text>
            {cantonesProvee.length === 0 ? (
              <Text style={styles.avisoVacio}>Elija una provincia para ver sus cantones.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.geoRow}>
                {cantonesProvee.map((c) => (
                  <TouchableOpacity
                    key={c.ciud_id}
                    style={[styles.geoBadge, cantonProveeSel === c.ciud_id && styles.badgeActiveBlue]}
                    onPress={() => setCantonProveeSel(c.ciud_id)}
                  >
                    <Text style={[styles.geoBadgeText, cantonProveeSel === c.ciud_id && styles.textWhite]}>{c.ciud_nombre}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity style={[styles.btnGuardar, { backgroundColor: '#3b82f6' }]} onPress={guardarProveedor}>
              <Plus color="#fff" size={20} />
              <Text style={styles.btnTexto}>Guardar Proveedor</Text>
            </TouchableOpacity>
          </View>

          {/* LISTADO DE PROVEEDORES */}
          <Text style={styles.seccionSubtitulo}>Proveedores Vinculados</Text>
          {listaProveedores.length === 0 ? (
            <Text style={styles.tablaVaciaText}>No se han agregado distribuidores todavía.</Text>
          ) : (
            listaProveedores.map((item) => (
              <View key={item.provee_id} style={styles.dataRowCard}>
                <View style={styles.rowHeader}>
                  <Text style={styles.rowTitle}>{item.provee_nombre}</Text>
                  <Text style={styles.rowBadgeCode}>{item.provee_codigo}</Text>
                </View>
                <Text style={styles.rowDetailText}>Teléfono: {item.provee_telefono || 'S/N'}</Text>
                <Text style={styles.rowDetailTextSub}>Dirección: {item.provee_direccion}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20 },
  tabBar: { flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 12, padding: 4, marginBottom: 20, marginTop: 10 },
  tabBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 8 },
  tabActive: { backgroundColor: '#3b82f6' },
  tabTexto: { color: '#64748b', fontWeight: '600', fontSize: 12 },
  textWhite: { color: '#fff' },
  formCard: { backgroundColor: '#1e293b', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#334155', marginBottom: 25 },
  formTitulo: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 15 },
  input: { backgroundColor: '#0f172a', color: '#fff', padding: 14, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#334155', fontSize: 14 },
  labelSelector: { color: '#94a3b8', fontSize: 13, marginBottom: 8, marginTop: 12, fontWeight: '500', flexDirection: 'row', alignItems: 'center', gap: 4 },
  avisoVacio: { color: '#f59e0b', fontSize: 12, fontStyle: 'italic', marginBottom: 15, paddingLeft: 4 },
  geoRow: { flexDirection: 'row', marginBottom: 10, paddingVertical: 4 },
  geoBadge: { backgroundColor: '#0f172a', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#334155' },
  badgeActiveBlue: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  badgeActiveGreen: { backgroundColor: '#10b981', borderColor: '#10b981' },
  geoBadgeText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  btnGuardar: { backgroundColor: '#10b981', padding: 15, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 22 },
  btnTexto: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  
  // Estilos agregados para las tablas de registros inferiores
  seccionSubtitulo: { fontSize: 16, fontWeight: '700', color: '#94a3b8', marginBottom: 12, marginTop: 5, paddingLeft: 2 },
  tablaVaciaText: { color: '#64748b', fontSize: 13, fontStyle: 'italic', marginBottom: 30, paddingLeft: 4 },
  dataRowCard: { backgroundColor: '#1e293b', padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#334155' },
  rowHeader: { flexDirection: 'row', justifyContent: 'between', alignItems: 'center', marginBottom: 6 },
  rowTitle: { color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 },
  rowBadgePrice: { color: '#10b981', fontSize: 14, fontWeight: '700', backgroundColor: '#064e3b', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  rowBadgeCedula: { color: '#3b82f6', fontSize: 12, fontWeight: '600', backgroundColor: '#1e3a8a', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  rowBadgeCode: { color: '#f59e0b', fontSize: 12, fontWeight: '600', backgroundColor: '#78350f', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  rowDetailText: { color: '#94a3b8', fontSize: 13, marginBottom: 2 },
  rowDetailTextSub: { color: '#64748b', fontSize: 12, fontStyle: 'italic' }
});