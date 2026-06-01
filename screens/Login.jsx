import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { ShieldCheck, User, Lock, LogIn } from 'lucide-react-native';
import { db } from '../database/database';

export default function Login({ onLoginSuccess }) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');

  const manejarLogin = () => {
    if (!usuario.trim() || !contrasena.trim()) {
      return Alert.alert('Campos incompletos', 'Por favor ingresa tu usuario y contraseña.');
    }

    try {
      // Consultamos si existe el usuario con esa clave en la base de datos local
      // Adaptado a la estructura típica de tus tablas locales (ej: t_usuarios o similar)
      const query = 'SELECT * FROM t_usuarios WHERE usua_login = ? AND usua_password = ?';
      const userMatch = db.getFirstSync(query, [usuario.trim(), contrasena.trim()]);

      if (userMatch) {
        Alert.alert('¡Bienvenido!', `Acceso concedido al sistema.`);
        // Callback para cambiar el estado global de la app a autenticado
        if (onLoginSuccess) {
          onLoginSuccess(userMatch);
        }
      } else {
        Alert.alert('Acceso Denegado', 'El usuario o la contraseña son incorrectos.');
      }
    } catch (e) {
      console.error("Error en el login:", e.message);
      Alert.alert('Error de Sistema', 'No se pudo verificar las credenciales en la base de datos.');
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Encabezado / Logo */}
        <View style={styles.headerContainer}>
          <View style={styles.logoCircle}>
            <ShieldCheck color="#3b82f6" size={48} />
          </View>
          <Text style={styles.appTitulo}>HospiControl</Text>
          <Text style={styles.appSubtitulo}>Sistema Integrado de Gestión</Text>
        </View>

        {/* Tarjeta de Formulario */}
        <View style={styles.loginCard}>
          <Text style={styles.cardTitulo}>Iniciar Sesión</Text>

          {/* Input Usuario */}
          <Text style={styles.labelInput}><User size={13} color="#94a3b8" /> Nombre de Usuario:</Text>
          <TextInput 
            style={styles.input} 
            placeholderTextColor="#64748b" 
            value={usuario}
            onChangeText={setUsuario}
            autoCapitalize="none"
          />

          {/* Input Contraseña */}
          <Text style={styles.labelInput}><Lock size={13} color="#94a3b8" /> Contraseña:</Text>
          <TextInput 
            style={styles.input} 
            placeholderTextColor="#64748b" 
            secureTextEntry={true}
            value={contrasena}
            onChangeText={setContrasena}
            autoCapitalize="none"
          />

          {/* Botón de Ingreso */}
          <TouchableOpacity style={styles.btnIngresar} onPress={manejarLogin}>
            <LogIn color="#fff" size={20} />
            <Text style={styles.btnTexto}>Ingresar al Sistema</Text>
          </TouchableOpacity>
        </View>

        {/* Pie de página descriptivo */}
        <Text style={styles.footerTexto}>Conexión Segura mediante Base de Datos Local</Text>
        
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  
  headerContainer: { alignItems: 'center', marginBottom: 35 },
  logoCircle: { backgroundColor: '#1e293b', padding: 20, borderRadius: 50, borderWidth: 1, borderColor: '#334155', marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 },
  appTitulo: { fontSize: 28, fontWeight: 'bold', color: '#fff', letterSpacing: 0.5 },
  appSubtitulo: { fontSize: 14, color: '#64748b', marginTop: 4, fontWeight: '500' },
  
  loginCard: { backgroundColor: '#1e293b', padding: 24, borderRadius: 20, borderWidth: 1, borderColor: '#334155', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 8 },
  cardTitulo: { fontSize: 19, fontWeight: '700', color: '#fff', marginBottom: 20, textAlign: 'center' },
  labelInput: { color: '#94a3b8', fontSize: 13, marginBottom: 8, marginTop: 4, fontWeight: '500', flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { backgroundColor: '#0f172a', color: '#fff', padding: 14, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#334155', fontSize: 15 },
  
  btnIngresar: { backgroundColor: '#3b82f6', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
  btnTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  footerTexto: { color: '#475569', fontSize: 12, textAlign: 'center', marginTop: 30, fontStyle: 'italic' }
});