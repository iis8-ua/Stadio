import { Image, StyleSheet, Text, View } from 'react-native'

export function FoundationScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/logo.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="Logo de STADIO"
      />
      <Text style={styles.brand}>STADIO</Text>
      <Text style={styles.title}>Fundación técnica</Text>
      <Text style={styles.subtitle}>
        Aplicación móvil de gestión integral del gimnasio, preparada para crecer por roles.
      </Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Base lista para la spec 020</Text>
      </View>
      <Text style={styles.footer}>STADIO · Gestión de gimnasio</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: '#111111',
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 16,
    borderRadius: 20,
  },
  brand: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  title: {
    marginTop: 8,
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 12,
    maxWidth: 320,
    textAlign: 'center',
    color: '#c7c7c7',
    fontSize: 14,
    lineHeight: 21,
  },
  badge: {
    marginTop: 24,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#d71920',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 32,
    color: '#8a8a8a',
    fontSize: 12,
  },
})
