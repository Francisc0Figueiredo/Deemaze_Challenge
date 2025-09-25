// SearchScreen.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Linking,
    Share,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Constants from 'expo-constants';

const UNSPLASH_ACCESS_KEY =
    process.env.EXPO_PUBLIC_UNSPLASH_ACCESS_KEY ||
    (Constants?.expoConfig?.extra as any)?.UNSPLASH_ACCESS_KEY ||
    '';

if (!UNSPLASH_ACCESS_KEY) {
    console.warn(
        '[Unsplash] Falta a chave de acesso. Define EXPO_PUBLIC_UNSPLASH_ACCESS_KEY no .env ' +
        'ou UNSPLASH_ACCESS_KEY em extra no app.config.'
    );
}

interface UnsplashUser {
    name: string;
    username: string;
}

interface UnsplashUrls {
    small: string;
    thumb: string;
}

interface UnsplashLinks {
    html: string;
}

export interface UnsplashPhoto {
    id: string;
    alt_description: string | null;
    description: string | null;
    width: number;
    height: number;
    urls: UnsplashUrls;
    user: UnsplashUser;
    links: UnsplashLinks;
}

interface UnsplashSearchResponse {
    total: number;
    total_pages: number;
    results: UnsplashPhoto[];
}

const searchUnsplash = async (
    query: string,
    signal?: AbortSignal
): Promise<UnsplashPhoto[]> => {
    if (!query.trim()) return [];

    const params = new URLSearchParams({
        query,
        page: '1',
        per_page: '30',
        client_id: UNSPLASH_ACCESS_KEY,
    });

    const res = await fetch(
        `https://api.unsplash.com/search/photos?${params.toString()}`,
        { signal }
    );

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Unsplash error ${res.status}: ${text}`);
    }
    const data: UnsplashSearchResponse = await res.json();
    return data.results ?? [];
};

const SearchBar: React.FC<{
    value: string;
    onChangeText: (t: string) => void;
    onClear: () => void;
    placeholder?: string;
}> = ({ value, onChangeText, onClear, placeholder = 'Pesquisar imagens…' }) => {
    return (
        <View style={styles.searchContainer}>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#9AA0A6"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
                style={styles.searchInput}
                returnKeyType="search"
            />
            {value.length > 0 && (
                <Pressable
                    accessibilityRole="button"
                    onPress={onClear}
                    style={styles.clearBtn}
                >
                    <Text style={styles.clearTxt}>×</Text>
                </Pressable>
            )}
        </View>
    );
};

const PhotoItem: React.FC<{ item: UnsplashPhoto }> = ({ item }) => {
    const ratio =
        item.width && item.height ? item.width / item.height : 1.5;

    const handleShare = async () => {
        try {
            const title =
                item.alt_description || item.description || 'Foto no Unsplash';
            await Share.share({
                message: `${title} — ${item.links.html}`,
                url: item.links.html,
                title,
            });
        } catch {
            // cancelado/erro -> ignorar
        }
    };

    return (
        <Pressable
            onPress={handleShare}
            onLongPress={() => Linking.openURL(item.links.html)}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel={
                (item.alt_description ||
                    item.description ||
                    'Foto no Unsplash') +
                ' — tocar para partilhar, manter premido para abrir'
            }
        >
            <Image
                source={{ uri: item.urls.small }}
                style={[styles.image, { aspectRatio: ratio }]}
                resizeMode="cover"
            />
            <View style={styles.metaRow}>
                <Text style={styles.title} numberOfLines={1}>
                    {item.alt_description || item.description || 'Sem descrição'}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                    por {item.user.name} (@{item.user.username})
                </Text>
            </View>
        </Pressable>
    );
};

// Debounce hook
function useDebounced<T>(value: T, delayMs = 450) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const h = setTimeout(() => setDebounced(value), delayMs);
        return () => clearTimeout(h);
    }, [value, delayMs]);
    return debounced;
}

const SearchScreen: React.FC = () => {
    const [query, setQuery] = useState('');
    const debounced = useDebounced(query, 450);
    const [results, setResults] = useState<UnsplashPhoto[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    const doSearch = useCallback(async (q: string) => {
        if (!q.trim()) {
            setResults([]);
            setError(null);
            return;
        }

        abortRef.current?.abort();
        const ctrl = new AbortController();
        abortRef.current = ctrl;

        setLoading(true);
        setError(null);
        try {
            const photos = await searchUnsplash(q, ctrl.signal);
            setResults(photos);
        } catch (e: any) {
            if (e?.name === 'AbortError') return;
            setError(e?.message || 'Erro ao pesquisar');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        doSearch(debounced);
    }, [debounced, doSearch]);

    const keyExtractor = useCallback((item: UnsplashPhoto) => item.id, []);

    const header = useMemo(
        () => (
            <View style={styles.header}>
                <Text style={styles.screenTitle}>Unsplash Search</Text>
                <SearchBar
                    value={query}
                    onChangeText={setQuery}
                    onClear={() => setQuery('')}
                />
            </View>
        ),
        [query]
    );

    return (
        <SafeAreaProvider style={styles.safe}>
            {header}

            {loading && results.length === 0 ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" />
                    <Text style={styles.status}>A pesquisar…</Text>
                </View>
            ) : error ? (
                <View style={styles.center}>
                    <Text style={styles.errorTxt}>{error}</Text>
                </View>
            ) : (
                <FlatList
                    data={results}
                    keyExtractor={keyExtractor}
                    contentContainerStyle={
                        results.length === 0 ? styles.emptyContainer : styles.listContent
                    }
                    renderItem={({ item }) => <PhotoItem item={item} />}
                    ListEmptyComponent={() => (
                        <Text style={styles.emptyTxt}>
                            Comece a escrever para pesquisar imagens.
                        </Text>
                    )}
                />
            )}
        </SafeAreaProvider>
    );
};

export default SearchScreen;

// ---- Styles ----
const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: '#0B0F14',
    },
    header: {
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 16,
        minHeight: 170,
        justifyContent: 'flex-end',
    },
    screenTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
    },
    searchContainer: {
        position: 'relative',
        backgroundColor: '#11161C',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#1F2937',
    },
    searchInput: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        color: '#E5E7EB',
        fontSize: 16,
    },
    clearBtn: {
        position: 'absolute',
        right: 8,
        top: 8,
        bottom: 8,
        width: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
    },
    clearTxt: {
        color: '#93A3AF',
        fontSize: 22,
        lineHeight: 22,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    status: {
        color: '#9CA3AF',
        marginTop: 8,
    },
    errorTxt: {
        color: '#FCA5A5',
        textAlign: 'center',
        paddingHorizontal: 16,
    },
    listContent: {
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    emptyContainer: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    emptyTxt: {
        color: '#9CA3AF',
        textAlign: 'center',
    },
    card: {
        backgroundColor: '#0E141B',
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#1F2937',
        marginBottom: 12,
    },
    image: {
        width: '100%',
        backgroundColor: '#0A0F14',
    },
    metaRow: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 2,
    },
    title: {
        color: '#E5E7EB',
        fontSize: 15,
        fontWeight: '600',
    },
    subtitle: {
        color: '#9CA3AF',
        fontSize: 12,
    },
});