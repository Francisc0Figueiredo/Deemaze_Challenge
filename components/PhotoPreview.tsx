import React, { useEffect, useState } from 'react';
import { StyleSheet, Image, View, TouchableOpacity, Alert, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AntDesign } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { CameraCapturedPicture } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const PhotoPreview = ({
                          photo,
                          handleRetakePhoto,
                      }: {
    photo: CameraCapturedPicture;
    handleRetakePhoto: () => void;
}) => {
    const router = useRouter();
    const [savedPath, setSavedPath] = useState<string | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    // Guarda uma cópia persistente em documentDirectory/assets/...
    useEffect(() => {
        const savePhoto = async () => {
            try {
                if (!photo?.uri) return;

                const assetsDir = FileSystem.documentDirectory + 'assets/';
                const dirInfo = await FileSystem.getInfoAsync(assetsDir);
                if (!dirInfo.exists) {
                    await FileSystem.makeDirectoryAsync(assetsDir, { intermediates: true });
                }

                const fileNameFromUri = photo.uri.split('/').pop() || `photo_${Date.now()}.jpg`;
                const dest = assetsDir + fileNameFromUri;

                await FileSystem.copyAsync({ from: photo.uri, to: dest });
                setSavedPath(dest);
            } catch (e: any) {
                console.error(e);
                Alert.alert('Erro ao guardar foto', e?.message ?? 'Tenta novamente.');
            }
        };

        savePhoto();
    }, [photo]);

    const cleanupPhotoFiles = async () => {
        try {
            const toDelete = new Set<string>();
            if (savedPath) toDelete.add(savedPath);
            if (photo?.uri) toDelete.add(photo.uri);

            await Promise.all(
                [...toDelete].map(async (p) => {
                    try {
                        const info = await FileSystem.getInfoAsync(p);
                        if (info.exists) await FileSystem.deleteAsync(p, { idempotent: true });
                    } catch (err) {
                        console.warn('Falha ao apagar:', p, err);
                    }
                })
            );

            setSavedPath(null);
        } catch (err) {
            console.error('Erro ao apagar ficheiros:', err);
        }
    };

    const onSharePress = async () => {
        if (isBusy) return;
        setIsBusy(true);
        try {
            const path = savedPath ?? photo?.uri;
            if (!path) {
                Alert.alert('Sem ficheiro', 'Não foi possível localizar a foto.');
                return;
            }
            const available = await Sharing.isAvailableAsync();
            if (!available) {
                Alert.alert('Partilha indisponível', 'Este dispositivo não suporta partilha.');
                return;
            }
            await Sharing.shareAsync(path);
        } catch (error) {
            console.error('Erro ao compartilhar:', error);
        } finally {
            await cleanupPhotoFiles();
            setIsBusy(false);
            handleRetakePhoto();
        }
    };

    const onRetakePress = async () => {
        if (isBusy) return;
        setIsBusy(true);
        try {
            await cleanupPhotoFiles();
        } finally {
            setIsBusy(false);
            handleRetakePhoto();
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Barra de pesquisa mais abaixo */}
            <View style={styles.header}>
                <SearchBarLauncher onPress={() => router.push('/(tabs)/search')} />
            </View>

            <View style={styles.box}>
                <Image
                    style={styles.previewContainer}
                    source={{ uri: 'data:image/jpg;base64,' + photo.base64 }}
                />
            </View>

            {/* Botões: X à esquerda, seta à direita, sem caixas */}
            <View style={styles.buttonRow}>
                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={onRetakePress}
                    accessibilityLabel="Fechar e voltar a tirar"
                    disabled={isBusy}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <AntDesign name="close" size={36} color="white" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={onSharePress}
                    accessibilityLabel="Partilhar foto"
                    disabled={isBusy}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <AntDesign name="send" size={36} color="white" />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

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
    container: {
        flex: 1,
        backgroundColor: 'black',
    },

    /* Header + Search (mais baixo) */
    header: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
        minHeight: 105,          // aumenta a área do topo
        justifyContent: 'flex-end', // empurra a barra para baixo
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
    searchPlaceholder: {
        color: '#9AA0A6',
        fontSize: 16,
        flexShrink: 1,
    },

    /* Foto mais baixa */
    box: {
        borderRadius: 15,
        padding: 1,
        width: '95%',
        backgroundColor: 'darkgray',
        justifyContent: 'center',
        alignItems: 'center',
        height: '62%',          // ↓ menos altura que antes (ex: 70%)
        alignSelf: 'center',
    },
    previewContainer: {
        width: '100%',
        height: '100%',
        borderRadius: 15,
    },

    /* Botões inferior — mais afastados, transparentes */
    buttonRow: {
        marginTop: '5%',
        flexDirection: 'row',
        justifyContent: 'space-between', // extremos
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 36,           // maior afastamento lateral
    },
    actionBtn: {
        backgroundColor: 'transparent',  // sem caixa cinzenta
        borderRadius: 12,
        paddingVertical: 6,              // apenas algum toque para hit area
        paddingHorizontal: 6,
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 44,
    },
});

export default PhotoPreview;
