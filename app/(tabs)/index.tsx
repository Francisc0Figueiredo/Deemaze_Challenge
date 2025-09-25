import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Button, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import PhotoPreviewSection from '@/components/PhotoPreview';

export default function App() {
    const router = useRouter();
    const [facing, setFacing] = useState<CameraType>('back');
    const [permission, requestPermission] = useCameraPermissions();
    const [photo, setPhoto] = useState<any>(null);
    const cameraRef = useRef<CameraView | null>(null);

    if (!permission) return <View />;

    if (!permission.granted) {
        return (
            <View style={styles.container}>
                <Button onPress={requestPermission} title="grant permission" />
            </View>
        );
    }

    function toggleCameraFacing() {
        setFacing((current) => (current === 'back' ? 'front' : 'back'));
    }

    const handleTakePhoto = async () => {
        if (cameraRef.current) {
            const options = { quality: 100, base64: true, exif: false };
            const takedPhoto = await cameraRef.current.takePictureAsync(options);
            setPhoto(takedPhoto);
        }
    };

    const handleRetakePhoto = () => setPhoto(null);

    if (photo) {
        return <PhotoPreviewSection photo={photo} handleRetakePhoto={handleRetakePhoto} />;
    }

    return (
        <View style={styles.container}>
            <CameraView style={styles.camera} facing={facing} ref={cameraRef} />

            <SafeAreaView pointerEvents="box-none" style={styles.overlay}>
                <View style={styles.header}>
                    <SearchBarLauncher onPress={() => router.push('/(tabs)/search')} />
                </View>
            </SafeAreaView>

            {/* Botões: shutter centrado (círculo vazio) + retweet só ícone à direita */}
            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.cameraButton}
                    onPress={handleTakePhoto}
                    accessibilityRole="button"
                    accessibilityLabel="Tirar fotografia"
                >
                    {/* sem ícone no interior — círculo vazio */}
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.retweetButton}
                    onPress={toggleCameraFacing}
                    accessibilityRole="button"
                    accessibilityLabel="Alternar câmara"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <AntDesign name="retweet" size={26} color="white" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const SearchBarLauncher = ({ onPress }: { onPress: () => void }) => {
    return (
        <Pressable
            onPress={onPress}
            style={styles.searchContainer}
            accessibilityRole="button"
            accessibilityLabel="Pesquisar imagens — tocar para abrir a pesquisa"
        >
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
                Pesquisar imagens…
            </Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center' },
    camera: { flex: 1 },

    overlay: { position: 'absolute', top: 0, left: 0, right: 0 },

    header: {
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 16,
        minHeight: 110,
        justifyContent: 'flex-end',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#11161C',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#1F2937',
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    searchPlaceholder: { color: '#9AA0A6', fontSize: 16, flexShrink: 1 },

    /* ---- Botões ---- */
    buttonContainer: {
        position: 'absolute',
        bottom: 64,
        left: 0,
        right: 0,
        alignItems: 'center', // centra o shutter
        justifyContent: 'center',
    },
    cameraButton: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: 'transparent',
        borderWidth: 3,
        borderColor: 'white',
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    retweetButton: {
        position: 'absolute',
        right: 102,
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
