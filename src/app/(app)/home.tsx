import {getSupabaseClient} from '@/lib/auth/supabase';
import {Modal,TextInput,TouchableOpacity,KeyboardAvoidingView,Platform} from 'react-native';
import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { authenticatedCustomerFetch } from '@/lib/customer/customer-api';
import { useContext } from "react";
import { FloatingFooterInset } from '@/components/shell/floating-footer';
import { useUnreadCustomerNotifications } from '@/lib/customer/customer-notifications';
import { SymbolView } from 'expo-symbols';
import { Colors } from '@/theme/tokens';
import {
  useRouter,
  usePathname,
} from 'expo-router';

import { StatusBar } from 'expo-status-bar';

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  getCustomerOrders,
  type CustomerOrder,
} from '@/lib/customer/customer-orders';

import {
  getCustomerPromotions,
  type CustomerPromotion,
} from '@/lib/customer/customer-promotions';

import {
  useCustomerSession,
} from '@/lib/customer/customer-session-provider';

const SHOP_URL =
  'https://voltemobile.com/shop';

const CHARCOAL = '#19151D';

const APP_BG =
  '#F5F5F7';

const SURFACE =
  '#FFFFFF';

const INK =
  '#11131A';

const MUTED =
  '#6E6E73';

const BORDER =
  '#E0E4EB';

const MAGENTA =
  '#C51B74';

function getFirstName(
  value: string | null,
) {
  const clean =
    String(
      value || '',
    ).trim();

  return (
    clean.split(/\s+/)[0] ||
    'there'
  );
}

function formatMoney(
  value: number,
) {
  return `J$${Math.round(
    value,
  ).toLocaleString(
    'en-US',
  )}`;
}

function formatDate(
  value: string | null,
) {
  if (!value) {
    return null;
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return null;
  }

  return date.toLocaleDateString(
    'en-US',
    {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    },
  );
}

function FixedHeader({
  name,
  onSearch,
  onNotifications,
  hasUnread,
}: {
  name: string;
  onSearch: () => void;
  onNotifications: () => void;
  hasUnread: boolean;
}) {
  return (
    <SafeAreaView
      edges={[
        'top',
      ]}
      style={
        styles.headerSafe
      }
    >
      <View
        style={
          styles.headerRow
        }
      >
        <Image
          source={require(
            '../../../assets/brand/volte-mobile-icon.png'
          )}
          resizeMode="contain"
          accessibilityLabel="VoLTE Mobile"
          style={
            styles.brandIcon
          }
        />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={hasUnread ? "Notifications, unread messages" : "Notifications"}
          onPress={onNotifications} hitSlop={4}
          style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}>
          <SymbolView name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
            size={21} tintColor="#E4E4E7" />
          {hasUnread && <View style={styles.unreadDot} />}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ask Volt AI assistant"
          onPress={
            onSearch
          }
          hitSlop={8}
          style={({
            pressed,
          }) => [
            styles.askVoltAction,
            pressed &&
              styles.pressed,
          ]}
        >
          <SymbolView name={{ ios: 'sparkle', android: 'auto_awesome', web: 'auto_awesome' }}
            size={18} tintColor="#FFD4E9" />
          <Text style={styles.askVoltLabel}>Ask Volt</Text>
        </Pressable>
        </View>
      </View>

      <Text
        numberOfLines={1}
        style={
          styles.greeting
        }
      >
        Hi, {name}
      </Text>
    </SafeAreaView>
  );
}

function HeroSlide({
  promotion,
  width,
}: {
  promotion:
    | CustomerPromotion
    | null;
  width: number;
}) {
  const fallback =
    promotion === null;

  const [imageFailed, setImageFailed] = useState(false);
  const imageSource =
    promotion?.imageUrl && !imageFailed
      ? {
          uri:
            promotion.imageUrl,
        }
      : require(
          '../../../assets/brand/volte-mobile-home-hero.png',
        );

  const sponsored = promotion?.eyebrow?.trim().toLowerCase() === 'sponsored';

  const eyebrow =
    (sponsored ? 'Sponsored' : promotion?.eyebrow) ||
    'POWERING EVERY CONNECTION!';

  const description =
    promotion?.description ||
    'Discover devices, accessories and services from VoLTE Mobile.';

  const ctaLabel =
    promotion
      ? promotion.ctaLabel
      : 'Shop VoLTE Mobile';

  const ctaUrl =
    promotion
      ? promotion.ctaUrl
      : SHOP_URL;

  return (
    <ImageBackground
      source={
        imageSource
      }
      onError={promotion?.imageUrl && !imageFailed ? () => setImageFailed(true) : undefined}
      resizeMode="cover"
      imageStyle={
        styles.heroImage
      }
      style={[
        styles.heroCard,
        {
          width,
        },
      ]}
      accessibilityLabel={
        promotion
          ? `${promotion.headline} promotion`
          : 'VoLTE Mobile'
      }
    >
      <View
        style={[
          styles.heroShade,
          !fallback && {
            backgroundColor:
              'rgba(4, 4, 8, 0.38)',
          },
        ]}
      />

      <View
        style={
          styles.heroContent
        }
      >
        <Text
          numberOfLines={1}
          style={
            styles.heroEyebrow
          }
        >
          {eyebrow}
        </Text>

        <Text
          numberOfLines={
            promotion
              ? 2
              : undefined
          }
          style={
            styles.heroTitle
          }
        >
          {promotion
            ? promotion.headline
            : (
                <>
                  Explore{'\n'}
                  what's next.
                </>
              )}
        </Text>

        <Text
          numberOfLines={2}
          style={
            styles.heroBody
          }
        >
          {description}
        </Text>

        {!sponsored && ctaLabel &&
        ctaUrl ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              ctaLabel
            }
            onPress={() => {
              void Linking
                .openURL(
                  ctaUrl,
                )
                .catch(
                  () => {},
                );
            }}
            style={({
              pressed,
            }) => [
              styles.heroButton,
              pressed &&
                styles.pressed,
            ]}
          >
            <Text
              numberOfLines={1}
              style={
                styles.heroButtonText
              }
            >
              {ctaLabel}
            </Text>

            <Text
              style={
                styles.heroButtonArrow
              }
            >
              ›
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ImageBackground>
  );
}

function Hero() {
  const {
    width:
      windowWidth,
  } =
    useWindowDimensions();

  const slideWidth =
    Math.max(
      windowWidth - 32,
      280,
    );

  const [
    promotions,
    setPromotions,
  ] =
    useState<
      CustomerPromotion[] | null
    >(null);

  const [
    activeIndex,
    setActiveIndex,
  ] =
    useState(0);

  useEffect(() => {
    let active = true;

    async function loadPromotions() {
      try {
        const result =
          await getCustomerPromotions();

        if (!active) {
          return;
        }

        setPromotions(
          result,
        );

        setActiveIndex(
          0,
        );
      } catch {
        if (!active) {
          return;
        }

        setPromotions(
          [],
        );

        setActiveIndex(
          0,
        );
      }
    }

    void loadPromotions();

    return () => {
      active = false;
    };
  }, []);

  const promotionCount = promotions?.length ?? 0;

  return (
    <View
      style={
        styles.heroZone
      }
    >
      <ScrollView
        horizontal
        pagingEnabled
        bounces={
          promotionCount >
          1
        }
        scrollEnabled={
          promotionCount >
          1
        }
        showsHorizontalScrollIndicator={
          false
        }
        style={
          styles.heroCarousel
        }
        onMomentumScrollEnd={(
          event,
        ) => {
          if (
            promotionCount <=
            1
          ) {
            return;
          }

          const nextIndex =
            Math.round(
              event
                .nativeEvent
                .contentOffset
                .x /
                slideWidth,
            );

          setActiveIndex(
            Math.max(
              0,
              Math.min(
                nextIndex,
                promotionCount -
                  1,
              ),
            ),
          );
        }}
      >
        {promotions === null ? (
          <View style={[styles.heroCard, { width: slideWidth }]} />
        ) : promotionCount > 0
          ? promotions.map(
              (
                promotion,
              ) => (
                <HeroSlide
                  key={
                    promotion.id
                  }
                  promotion={
                    promotion
                  }
                  width={
                    slideWidth
                  }
                />
              ),
            )
          : (
              <HeroSlide
                promotion={
                  null
                }
                width={
                  slideWidth
                }
              />
            )}
      </ScrollView>

      {promotions && promotionCount >
      1 ? (
        <View
          style={
            styles.carouselDots
          }
        >
          {promotions.map(
            (
              promotion,
              index,
            ) => (
              <View
                key={
                  promotion.id
                }
                style={[
                  styles.carouselDot,
                  index ===
                    activeIndex &&
                    styles.carouselDotActive,
                ]}
              />
            ),
          )}
        </View>
      ) : null}
    </View>
  );
}

function BagIcon() {
  return (
    <View
      style={
        styles.activityIconBubble
      }
    >
      <View
        style={
          styles.bag
        }
      >
        <View
          style={
            styles.bagHandle
          }
        />
      </View>
    </View>
  );
}

function RecentActivity({
  orders,
  loading,
  failed,
  onViewAll,
}: {
  orders: CustomerOrder[];
  loading: boolean;
  failed: boolean;
  onViewAll: () => void;
}) {
  const order =
    orders[0] || null;

  const item =
    order?.items[0] ||
    null;

  return (
    <View
      style={
        styles.section
      }
    >
      <View
        style={
          styles.sectionHeader
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Recent activity
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={
            onViewAll
          }
          hitSlop={8}
          style={({
            pressed,
          }) =>
            pressed
              ? styles.pressed
              : undefined
          }
        >
          <Text
            style={
              styles.viewAll
            }
          >
            View all ›
          </Text>
        </Pressable>
      </View>

      <View
        style={
          styles.activityCard
        }
      >
        {loading ? (
          <View
            style={
              styles.loadingRow
            }
          >
            <ActivityIndicator
              size="small"
            />

            <Text
              style={
                styles.bodyText
              }
            >
              Loading your latest order…
            </Text>
          </View>
        ) : failed ? (
          <>
            <BagIcon />

            <View
              style={
                styles.activityCopy
              }
            >
              <Text
                style={
                  styles.cardTitle
                }
              >
                Recent activity unavailable
              </Text>

              <Text
                style={
                  styles.bodyText
                }
              >
                Please try again shortly.
              </Text>
            </View>
          </>
        ) : order ? (
          <>
            <BagIcon />

            <View
              style={
                styles.activityCopy
              }
            >
              <Text
                numberOfLines={1}
                style={
                  styles.cardTitle
                }
              >
                {
                  item?.name ||
                  'VoLTE Mobile order'
                }
              </Text>

              <Text
                style={
                  styles.bodyText
                }
              >
                {[
                  order.receiptNumber,
                  formatDate(
                    order.createdAt,
                  ),
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>

              <View
                style={
                  styles.orderMeta
                }
              >
                <Text
                  style={
                    styles.orderAmount
                  }
                >
                  {
                    formatMoney(
                      order.total,
                    )
                  }
                </Text>

                <Text
                  style={
                    order.paid
                      ? styles.paidStatus
                      : styles.orderStatus
                  }
                >
                  {
                    order.paid
                      ? 'Paid'
                      : order.orderStatus ||
                        'Recorded'
                  }
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <BagIcon />

            <View
              style={
                styles.activityCopy
              }
            >
              <Text
                style={
                  styles.cardTitle
                }
              >
                No online orders yet
              </Text>

              <Text
                style={
                  styles.bodyText
                }
              >
                Your latest online
                purchases will appear here.
              </Text>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

function OffersPreview({
  onPress,
}: {
  onPress: () => void;
}) {
  const { customer } = useCustomerSession();
  const [preview, setPreview] = useState<{owner:typeof customer; title:string; copy:string} | null>(null);
  useFocusEffect(useCallback(() => {
    setPreview(null);
    if (!customer) return;
    const controller = new AbortController();
    const get = async (path:string) => {
      const res=await authenticatedCustomerFetch('/api/public/'+path,{signal:controller.signal});
      return res.ok ? await res.json() : null;
    };
    void Promise.all([get('customer-welcome-offer').catch(()=>null),get('customer-trade-up-offers').catch(()=>null)])
      .then(([welcome, trade])=>{
        if(controller.signal.aborted) return;
        const upgrade=Array.isArray(trade?.offers) && trade.offers.find((o:{selectedOptionId?:string})=>!o.selectedOptionId);
        const offer=welcome?.offer;
        const waiver=offer?.firstInstallmentWaiver;
        if(upgrade) setPreview({owner:customer,title:upgrade.deviceName || 'Your upgrade offer',
          copy:upgrade.subjectToAvailability ? 'Review Trade-Up terms · Subject to availability' : 'Compare your Trade-Up options'});
        else if(trade?.invitation?.model && !trade.invitation.accepted && Date.parse(trade.invitation.expires)>Date.now())
          setPreview({owner:customer,title:trade.invitation.model,copy:'Your Trade-Up invitation · Request a quote'});
        else if(offer?.headline && waiver && !waiver.acceptedAt && Date.parse(waiver.expiresAt)>Date.now())
          setPreview({owner:customer,title:offer.headline,copy:'First device instalment waived on approval · View terms'});
      }).catch(()=>undefined);
    return ()=>controller.abort();
  },[customer]));
  const active = preview?.owner===customer ? preview : null;
  return (
    <View
      style={
        styles.section
      }
    >
      <Text
        style={
          styles.sectionTitle
        }
      >
        Offers
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={
          onPress
        }
        style={({
          pressed,
        }) => [
          styles.offerCard,
          pressed &&
            styles.pressed,
        ]}
      >
        <View style={styles.activityIconBubble} accessible={false}>
          <SymbolView name={{ ios: 'gift', android: 'redeem', web: 'redeem' }}
            size={25} tintColor="#B41D70" />
        </View>
        <View
          style={
            styles.offerCopy
          }
        >
          <Text
            style={
              styles.cardTitle
            }
          >
            {active?.title || "Your offers"}
          </Text>

          <Text
            style={
              styles.bodyText
            }
          >
            {active?.copy || "See offers selected for your VoLTE Mobile account."}
          </Text>
        </View>

        <Text
          style={
            styles.offerArrow
          }
        >
          ›
        </Text>
      </Pressable>
    </View>
  );
}

export default function HomeScreen() {
  const footerInset = useContext(FloatingFooterInset);
  const hasUnread = useUnreadCustomerNotifications();
  const pathname = usePathname();
  const router =
    useRouter();

  const {
    customer,
  } =
    useCustomerSession();

  const [
    orders,
    setOrders,
  ] =
    useState<
      CustomerOrder[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    failed,
    setFailed,
  ] =
    useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result =
          await getCustomerOrders();

        if (!active) {
          return;
        }

        setOrders(result);
        setFailed(false);
      } catch {
        if (!active) {
          return;
        }

        setOrders([]);
        setFailed(true);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  const name =
    useMemo(
      () =>
        getFirstName(
          customer?.full_name ||
            null,
        ),
      [customer?.full_name],
    );

  return (
    <View
      style={
        styles.screen
      }
    >
      {pathname === '/home' && <StatusBar style="light" />}
      <FixedHeader
        name={name}
        hasUnread={hasUnread}
        onNotifications={() => router.navigate('/notifications')}
        onSearch={() =>
          router.navigate(
            '/ask-volt',
          )
        }
      />

      <ScrollView
        style={
          styles.scroll
        }
        contentContainerStyle={
          [styles.scrollContent, { paddingBottom: footerInset + 16 }]
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        <Hero />

        <View
          style={
            styles.content
          }
        >
          <RecentActivity
            orders={orders}
            loading={loading}
            failed={failed}
            onViewAll={() =>
              router.navigate(
                '/order-history',
              )
            }
          />

          <ChristmasGift />
          <OffersPreview
            onPress={() =>
              router.navigate(
                '/offers',
              )
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor:
        APP_BG,
    },

    headerSafe: {
      backgroundColor:
        CHARCOAL,
      paddingBottom: 18,
    },

    headerRow: {
      minHeight: 44,
      paddingHorizontal: 20,
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
    },

    brandIcon: {
      width: 22,
      height: 24,
    },

    unreadDot: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: '#FFFFFF',
      backgroundColor: '#E52C8D',
    },

    headerAction: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },

    askVoltAction: { minHeight: 44, borderRadius: 22, paddingHorizontal: 13, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: '#382233', borderWidth: StyleSheet.hairlineWidth, borderColor: '#63374F' },
    askVoltLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },

    greeting: {
      paddingHorizontal: 20,
      paddingTop: 8,
      color:
        SURFACE,
      fontSize: 28,
      lineHeight: 34,
      fontWeight:
        '700',
      letterSpacing:
        -0.7,
    },

    scroll: {
      flex: 1,
      backgroundColor:
        APP_BG,
    },

    scrollContent: {
      paddingBottom: 30,
    },

    heroZone: {
      position: 'relative',
      paddingHorizontal: 16,
      paddingTop: 16,
      backgroundColor:
        APP_BG,
    },

    heroCarousel: {
      height: 272,
    },

    heroCard: {
      height: 272,
      overflow:
        'hidden',
      justifyContent:
        'flex-end',
      borderRadius: 26,
      backgroundColor:
        '#15161A',
    },

    heroImage: {
      borderRadius: 26,
    },

    heroShade: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor:
        'rgba(4, 4, 8, 0.18)',
    },

    heroContent: {
      flex: 1,
      width: '64%',
      justifyContent:
        'flex-end',
      paddingLeft: 22,
      paddingRight: 12,
      paddingTop: 24,
      paddingBottom: 22,
      gap: 6,
    },

    heroEyebrow: {
      color:
        '#F6EEF4',
      fontSize: 9,
      lineHeight: 13,
      fontWeight:
        '700',
      letterSpacing: 1.35,
    },

    heroTitle: {
      color:
        '#FFFFFF',
      fontSize: 27,
      lineHeight: 30,
      fontWeight:
        '700',
      letterSpacing:
        -0.7,
    },

    heroBody: {
      color:
        'rgba(255,255,255,0.88)',
      fontSize: 13,
      lineHeight: 18,
    },

    heroButton: {
      minHeight: 40,
      marginTop: 4,
      paddingHorizontal: 16,
      borderRadius: 20,
      alignSelf:
        'flex-start',
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'center',
      gap: 7,
      backgroundColor:
        'rgba(255,255,255,0.94)',
    },

    heroButtonText: {
      color:
        '#1D1D1F',
      fontSize: 13,
      fontWeight:
        '700',
    },

    heroButtonArrow: {
      color:
        '#1D1D1F',
      fontSize: 23,
      lineHeight: 23,
      fontWeight:
        '500',
    },

    carouselDots: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 10,
      height: 10,
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'center',
      gap: 8,
    },

    carouselDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor:
        'rgba(255, 255, 255, 0.62)',
    },

    carouselDotActive: {
      width: 18,
      backgroundColor:
        MAGENTA,
    },

    content: {
      paddingHorizontal: 16,
      paddingTop: 22,
      gap: 24,
    },

    section: {
      gap: 12,
    },

    sectionHeader: {
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      gap: 12,
    },

    sectionHeading: {
      flex: 1,
      gap: 4,
    },

    sectionEyebrow: {
      color:
        MAGENTA,
      fontSize: 10,
      lineHeight: 14,
      fontWeight:
        '700',
      letterSpacing: 1.0,
    },

    sectionTitle: {
      color:
        INK,
      fontSize: 20,
      lineHeight: 25,
      fontWeight:
        '700',
      letterSpacing:
        -0.35,
    },

    viewAll: {
      color:
        MAGENTA,
      fontSize: 13,
      lineHeight: 18,
      fontWeight:
        '600',
    },

    activityCard: {
      minHeight: 96,
      padding: 16,
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: BORDER,
      backgroundColor:
        SURFACE,
      flexDirection:
        'row',
      alignItems:
        'center',
      gap: 14,
    },

    activityIconBubble: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        '#F8EAF2',
    },

    bag: {
      width: 23,
      height: 24,
      marginTop: 5,
      borderWidth: 2,
      borderRadius: 3,
      borderColor:
        MAGENTA,
    },

    bagHandle: {
      position:
        'absolute',
      top: -8,
      left: 5,
      width: 11,
      height: 10,
      borderWidth: 2,
      borderBottomWidth: 0,
      borderTopLeftRadius: 6,
      borderTopRightRadius: 6,
      borderColor:
        MAGENTA,
    },

    activityCopy: {
      flex: 1,
      gap: 5,
    },

    cardTitle: {
      color:
        INK,
      fontSize: 17,
      lineHeight: 22,
      fontWeight:
        '700',
      letterSpacing:
        -0.2,
    },

    bodyText: {
      color:
        MUTED,
      fontSize: 14,
      lineHeight: 20,
    },

    loadingRow: {
      flexDirection:
        'row',
      alignItems:
        'center',
      gap: 12,
    },

    orderMeta: {
      marginTop: 5,
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      gap: 10,
    },

    orderAmount: {
      color:
        INK,
      fontSize: 14,
      fontWeight:
        '700',
    },

    paidStatus: {
      color:
        '#16854B',
      fontSize: 11,
      fontWeight:
        '700',
    },

    orderStatus: {
      color:
        MUTED,
      fontSize: 11,
      fontWeight:
        '700',
    },

    offerCard: {
      minHeight: 96,
      padding: 18,
      borderRadius: 22,
      backgroundColor:
        SURFACE,
      overflow:
        'hidden',
      flexDirection:
        'row',
      alignItems:
        'center',
      gap: 14,

      shadowColor:
        '#000000',
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.025,
      shadowRadius: 9,
      elevation: 0,
    },

    offerGlowOne: {
      position:
        'absolute',
      width: 150,
      height: 150,
      borderRadius: 75,
      right: -42,
      top: -72,
      backgroundColor:
        '#F7EAF4',
    },

    offerGlowTwo: {
      position:
        'absolute',
      width: 130,
      height: 130,
      borderRadius: 65,
      right: 18,
      bottom: -88,
      backgroundColor:
        '#F4ECFF',
    },

    offerIconBubble: {
      width: 50,
      height: 50,
      borderRadius: 25,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        '#FBEAF3',
    },

    offerIcon: {
      color:
        MAGENTA,
      fontSize: 27,
      lineHeight: 30,
      fontWeight:
        '500',
    },

    offerCopy: {
      flex: 1,
      gap: 5,
    },

    offerArrowBubble: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems:
        'center',
      justifyContent:
        'center',
      backgroundColor:
        '#F3F4F6',
    },

    offerArrow: {
      color:
        '#8E8E93',
      fontSize: 28,
      lineHeight: 30,
      fontWeight:
        '400',
      marginLeft: 4,
    },

    pressed: {
      opacity: 0.76,
    },
  });

type ChristmasState={state:string;order?:string;kind?:string;label?:string;name?:string;terms?:string;delivery?:boolean;deadline?:string};
function ChristmasGift(){
 const [campaignLive,setCampaignLive]=useState(false);
 const [visible,show]=useState(false),[gift,setGift]=useState<ChristmasState|null>(null),[busy,wait]=useState(false),[address,edit]=useState(""),[delivery,ship]=useState(false),[error,say]=useState("");
 const refresh=useCallback(async(action="status",order?:string,method="pickup",location="")=>{
   wait(true);say("");
   try{
    const client=getSupabaseClient();
    const {data,error}=await client.rpc("vm_gift",{action,args:{order,method,address:location}});
    if(error||!data)throw Error();
    const live=await client.rpc("vm_gift_live");
    setCampaignLive(!live.error&&live.data===true);
    setGift(data);
   }catch{setCampaignLive(false);say("Unable to confirm your gift. Please check again.")}
   finally{wait(false)}
 },[]);
 useFocusEffect(useCallback(()=>{setCampaignLive(false);setGift(null);void refresh();return ()=>{show(false);edit("");ship(false);setCampaignLive(false)}},[refresh]));
 const outstanding=gift?.state==="claimed"||(gift?.state==="revealed"&&!!gift.deadline&&Date.parse(gift.deadline)>Date.now());
 if(!gift||["closed","ineligible","expired"].includes(gift.state)||(!campaignLive&&!outstanding))return null;
 const giftTitle=campaignLive?"Your holiday gift":"Your gift claim";
 const physical=gift.kind==="physical";
 const close=()=>{show(false);ship(false);edit("")};
 return <>
 <Pressable accessibilityRole="button" style={{backgroundColor:"#FFF",marginVertical:14,padding:16,borderRadius:20,borderWidth:StyleSheet.hairlineWidth,borderColor:"#E3E3E6",flexDirection:"row",alignItems:"center",gap:14}} onPress={()=>{show(true);void refresh()}}>
 <View style={{width:44,height:44,borderRadius:14,backgroundColor:"#F7E7EF",alignItems:"center",justifyContent:"center"}}><SymbolView name={{ios:"gift",android:"redeem",web:"redeem"}} size={24} tintColor={Colors.brand.secondary}/></View><View style={{flex:1,gap:3}}><Text style={{fontSize:17,color:"#19191D",fontWeight:"600"}}>{giftTitle}</Text><Text style={{fontSize:14,color:"#66666D"}}>{gift.order?"View details":"Discover your gift"}</Text></View><Text style={{fontSize:24,color:"#77777D"}}>›</Text>
 </Pressable>
 <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
 <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":"height"} style={{flex:1,backgroundColor:"#100519cc",justifyContent:"center",padding:20}}>
 <ScrollView style={{flexGrow:0,backgroundColor:"#FFFFFF",borderRadius:26}} contentContainerStyle={{padding:24,gap:14}} keyboardShouldPersistTaps="handled">
 <Pressable accessibilityRole="button" accessibilityLabel="Close gift" onPress={close} style={{alignSelf:"flex-end",width:44,height:44,borderRadius:22,backgroundColor:"#F1F1F3",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:24,color:"#202126"}}>×</Text></Pressable>
 <Text style={{color:"#9E185B",fontWeight:"600"}}>{giftTitle}</Text>
 <Text style={{fontSize:24,color:"#202126",fontWeight:"700",textAlign:"left"}}>{gift.label?gift.label+" · J$0":"A little something from us"}</Text>
 <Text style={{color:"#202126",textAlign:"left"}}>{error||({ready:"Thank you for being part of VoLTE Mobile. One gift per eligible customer, while supplies last.",revealed:"Merry Christmas! Claim your complimentary gift.",claimed:"Claim received. Our team will confirm fulfilment.",fulfilled:gift.kind==="points"?"Points added to your account.":"Gift fulfilled.",expired:"Claim period ended.",empty:"All gifts have been reserved."} as Record<string,string>)[gift.state]}</Text>
 {gift.state==="ready"&&<Text style={{color:"#65656C"}}>{gift.terms}</Text>}
 {gift.order&&<Text style={{color:"#202126"}}>Reference · {gift.order.slice(0,8).toUpperCase()}</Text>}
 {gift.state==="revealed"&&gift.deadline&&<Text style={{color:"#202126"}}>Claim by {new Date(gift.deadline).toLocaleString("en-JM",{timeZone:"America/Jamaica"})} Jamaica time</Text>}
 {physical&&gift.state==="revealed"&&<>
 <Text style={{color:"#202126"}}>{delivery?"Delivery fee quoted separately":"Free in-store collection"}</Text>
 {gift.delivery&&<Pressable onPress={()=>ship(!delivery)}><Text style={{color:"#9E185B"}}>{delivery?"Switch to collection":"Request delivery"}</Text></Pressable>}
 {delivery&&<TextInput multiline maxLength={450} placeholder="Street, town and parish" placeholderTextColor="#625767" value={address} onChangeText={edit} style={{backgroundColor:"#F2F2F4",color:"#181524",borderRadius:12,padding:12}}/>}
 </>}
 {["ready","revealed"].includes(gift.state)&&<TouchableOpacity disabled={busy||delivery&&address.trim().length<10} onPress={()=>void refresh(gift.state==="ready"?"open":"claim",gift.order,delivery?"delivery":"pickup",address)} style={{backgroundColor:"#C01C70",padding:15,borderRadius:24}}><Text style={{textAlign:"center",fontWeight:"800",color:"#FFFFFF"}}>{busy?"Checking…":gift.state==="ready"?"Unwrap my gift":"Claim my gift"}</Text></TouchableOpacity>}
 <Pressable onPress={close}><Text style={{textAlign:"center",color:"#202126",padding:10}}>Close</Text></Pressable>
 </ScrollView></KeyboardAvoidingView></Modal></>
}

