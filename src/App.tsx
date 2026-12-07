import React, { useState, useEffect, useRef } from 'react';
import { AdminWhatsAppChat } from './components/AdminWhatsAppChat';
import { getToken } from 'firebase/messaging';
import { messaging } from './lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  IceCream, 
  X, 
  ShoppingBag, 
  ShoppingCart,
  MessageCircle, 
  Settings,
  Trash2,
  Edit,
  Check,
  Copy,
  CreditCard,
  QrCode,
  Printer,
  LayoutDashboard,
  Package,
  History,
  RefreshCcw,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Calculator,
  MapPin,
  Instagram,
  CupSoda,
  Soup,
  Upload,
  Sliders,
  Cherry,
  Plus,
  Truck,
  Star,
  Search,
  Archive,
  Banknote
} from 'lucide-react';
import axios from 'axios';
import AnimatedBackground from './components/AnimatedBackground';
import { Confetti } from './components/Confetti';
import { DeliveryConsole } from './components/DeliveryConsole';
import { OrderLiveTracker } from './components/OrderLiveTracker';
import { Product, Order } from './types';

// --- Custom Icons ---
const AcaiBowlIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {/* Base Bowl */}
    <path d="M4 12c0 4.418 3.582 8 8 8s8-3.582 8-8" fill="currentColor" fillOpacity="0.2" />
    <path d="M3 11h18" />
    <path d="M4 11c0 4.418 3.582 8 8 8s8-3.582 8-8" />
    <path d="M8 19h8" />
    {/* Creamy Acai / Ice Cream Top */}
    <path d="M6 11c0-2 1.5-3.5 3-4s2-2 4-2 2.5 1.5 4 2 3 2 3 4" fill="currentColor" fillOpacity="0.3" />
    {/* Fruits/Toppings (strawberries/banana slices) */}
    <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
    <circle cx="12" cy="6" r="1.5" fill="currentColor" />
    <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
    <path d="M12 7.5v3.5" />
  </svg>
);

const PopsicleBittenIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 14V6c0-3.3-2.7-6-6-6S5 2.7 5 6v8c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2Z" />
    <path d="M11 16v4" />
    <path d="M17 6a3 3 0 0 0-3-3" />
  </svg>
);

// --- Components ---

const Logo = ({ className = "" }: { className?: string; light?: boolean }) => (
  <div className={`flex items-center gap-4 ${className} group cursor-default select-none`}>
    <motion.div 
      animate={{ 
        y: [0, -6, 0],
        rotate: [-6, -3, -6]
      }}
      transition={{ 
        duration: 5, 
        repeat: Infinity, 
        ease: "easeInOut" 
      }}
      className="w-20 h-20 md:w-28 md:h-28 flex-shrink-0 bg-white rounded-full flex items-center justify-center shadow-[0_8px_25px_rgba(0,0,0,0.2)] overflow-hidden border-[4px] border-white z-10 transition-transform group-hover:scale-105"
    >
       <div className="relative w-full h-full flex items-center justify-center">
          {/* Official Brand Logo Image */}
          <img 
            src="/Logo.png"
            alt="Amarena Official Logo" 
            className="w-full h-full object-contain p-2"
          />
          {/* Clearer glossy overlay */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/20 pointer-events-none" />
       </div>
    </motion.div>
    <div className="flex-1 text-center text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
       <h1 className="font-brand text-4xl md:text-5xl leading-none tracking-tight text-white mb-1">Amarena</h1>
       <div className="flex items-center justify-center gap-3">
          <div className="h-[1px] w-4 bg-white/30" />
          <p className="text-amarena-green font-black text-[10px] tracking-[0.4em] uppercase">SORVETES</p>
          <div className="h-[1px] w-4 bg-white/30" />
       </div>
       <p className="text-white/50 text-[9px] font-bold tracking-widest uppercase mt-2">Passos — MG</p>
    </div>
  </div>
);

/* REMOVED MESSY BASE64 */
const LogoOldPart1 = () => null;
/*
            src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAGAAQ8DASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD36jNJ3pTQAZo7UetJQAtGeaBR3oASlo7UUAGfakpRRQAfhR3pKXvQAZooo7UAGfaj8KKKAEpc+1JS0AH4UdqKSgBaM80Ud6ACiiigA70Ud6M0AFHek7UtABmiijtQAfhSUtFAB2oFJS96ACg9aKDQAUUUUAFJ3paO9AB2oo7UUAHeiiigAo70cUd6ADNFHajtQAZoo4ooAKKO1BoAM0dBRxR2oAKKKKACijsaO1ABmijjNFAB2o70cYooAO9AoFHFABR3oo4oAKBR2ooAKOaMc0HrQAUlLSUALmjmgUd6ACijtRQAUlLikoAXNHNGKP5UAGaSil9qADNFJS0AGeKKSjtQAuaO1FHagAo5pKWgA60UYpKAFzzRRikoAXNHejFFABR0pKWgAo6UUUAFHeigUAH40HrRR3oAKKPwo7UAHvmjvRR3oAM0UdqKADvRR3o9aACjvR+FHegAo7UUUAFFFHrQAUfWij8KACjtRR2oAKKKO9AB1ooo7UAHejvR3ozQAUd6PwooAO9HSgUfhQAUd6KKACjNH4UUAGaO9H5UUAJRS0lAC5ooo70AHaijFFAB3ooFFABmijFHegApKXHFHagAooooASlooNABR2oo7UAJS0UUAHaj8aMUUAFFFFABmiiigAo7UYooAPxo5zRRQAUCjFFABxiijmg9aACijrR2oAKM0c0DrQAUUc0UAHeijmigAoHWjmjvQAUZo5ooAKKOaKACijtRQAUdqKO1ABSUpo70AFHpR60dqADvRRzRQAUd6O1GeaAEopeaKACiijvQAlLRzR6UAGaKKDQAUlL60dqAEpe9AoHWgA7UlLRQAlFKKKAEpaOtHegBKWijtQAUUUUAJRS0fWgAo7UUdqAEopaKADtSUtHagBO9LRSd6AFpKXtRQAlFLRQAlFLRQAlKKKBQAfhQetFFAAO9FFFABRRSUAL2oo7UUAHej8KPxooAO1HeijPNABR+FH40UAFHrR+NFAB2oo7UUAFHaijt1oAD0oo/GjvQAUUUfjQAd6KO/WigA7Ud6O1HegAo/Cj8aSgBaPWiigAoo/GgUAFHeig0AFJS0dqACjvRR0NABRR2ooAKPWiigA7Ud6KO9ABSUtHagAzRRR60AHajNJWT4g8RWHhyyWe8Ls8jbIYYxl5G9AP6/wCIobsTKUYLmk7I16O1YnhzWb7W4Jp7vR5tNVWAjEzZaQeuCoIrb7UBCanHmWwUfhSfWl5zQUGaKO1HagA70UfWigA7UUdqDQAUlKKKACiig0AFA60UUAFHekooAUd6KO1JQAuaKTvS0AGTiijtRQAUc0UlAC9qOho7VxNzear4wvZrPRrlrDRoXMc9+g+edh1WL0A/vf86im7GdSpydLt9Dpr7XtJ0x9l9qVrbyHkJJKA35daqxeLvD07hU1qy3HgBpQufzqnY+APDdkmG09bmQ8tJcsZGY+p7fkBTb/4feGr6MqNOW2bGA9sxQj8Oh/EGl7xi3ibXSXpr+Z06urqGRgykcEHINL0rya70fxF8PJTfaVdPeaSDukiYcKP9te3+8v44Fde3iuPU/Aeo61pp2Tw20hKHkxSBSefXHX3FLntuXhazrVFRkuWfZ/5mymuWMmpnToZJJrhTiTyomdIjjOHcDap9ic1g6be6VeeLJbm9uoTqTgx2Fu5+ZIFyNyj+85DN67dtaHgqGCHwZpJhAzJbJLIe7SMMsSe5yTXEfFrTbXT2sNctP3F+0u1mTjdsXcr49V2gZ9CPQVnObjT5z2KGAo4jGfVm2t0v8S2b7Ly19T1ajnFRwMzwRu4wzKCR6Gn1uecLmiisLUdenS5ez0fTpNRu0IEhDCOGE+jue+OdoyfXGRQ3YmU1FXZu80c1yLt8QCS6p4eC9o8yk4+tMtfG0lpfx6f4m01tKnk4jn374JP+Bdv1x3IqeZGP1iKfvJr1R2PejmkyDyOlLVHQHajvRRQAUc0lLQAUUUd6ACgZpKUUAFBo/Cg0AHNJS0dqACk70tGaADtSUvaigA70UVV1G9GnadcXjQSzLBGZDHCAXYDk4BIyaG7DinJpIra+LiXSJbW0YrcXRFurjqgY4Zh7qu5vwq3Y2VvptlBZWsYjghQIijsBXO2+seI9YiinsdDtrS3cB4pr+5ySpH3giA9j3IrL1m91211/RNJbV2nuL2YmeKygWFUgHVstuYEdQc87SPSsnUS1sdVPL5SqNOSUrPrfRK72ul82jvQc9KO1eV+ANYj0r+35729nayF6sNvGd0rPIWkJ2qMksRgnA7EmvRNK13T9aWUWUpaSEhZoZI2jkjJ6blYAjPanTqqaT6lYzA1MNUlHdK2ttNUv8xzatpzao2kvcx/bDGH8h+CynPTPDdD0rjLTR4/DHj5bGBc6TrkMieSR8qOqliPpjOPZvauq17wxpniKFFvoSJY/DVTxnbJGfY/0kViJ4X8TWLKtj4raSFD8iXlssjL/AMDOT/KnK541aNRzT5b2d01v+NjIHhzxn4VaS28M3cF3pZYtFBcY3RZOSOcfz59KxZraZNeg1Hx1qsU80DAw6dbESyM2chdqgKoyB1+9gAmuxk8KeJNQOzU/Fs3kHrHaQCIn/gQP8wa1dD8H6N4fIks7XdcY5uJjvkP49B+AFZexT9PU9d5zjZp8kIxk95tLm/Dq++hljVvGOs86ZpEGmWx5E2ouS5Hsg+6fqDSr4c8WyfPP4yZW/uxWSYH6j+VdjSZzxW3L36P36PD8KACjtRR2oAKKKO9AB1ooo7UAHejvR3ozQAUd6PwooAO9HSgUfhQAUd6KKACjNH4UUAGaO9H5UUAJRS0lAC5ooo70AHaijFFAB3ooFFABmijFHegApKXHFHagAooooASlooNABR2oo7UAJS0UUAHaj8aMUUAFFFFABmiiigAo7UYooAPxo5zRRQAUCjFFABxiijmg9aACijrR2oAKM0c0DrQAUUc0UAHeijmigAoHWjmjvQAUZo5ooAKKOaKACijtRQAUdqKO1ABSUpo70AFHpR60dqADvRRzRQAUd6O1GeaAEopeaKACiijvQAlLRzR6UAGaKKDQAUlL60dqAEpe9AoHWgA7UlLRQAlFKKKAEpaOtHegBKWijtQAUUUUAJRS0fWgAo7UUdqAEopaKADtSUtHagBO9LRSd6AFpKXtRQAlFLRQAlFLRQAlKKKBQAfhQetFFAAO9FFFABRRSUAL2oo7UUAHej8KPxooAO1HeijPNABR+FH40UAFHrR+NFAB2oo7UUAFHaijt1oAD0oo/GjvQAUUUfjQAd6KO/WigA7Ud6O1HegAo/Cj8aSgBaPWiigAoo/GgUAFHeig0AFJS0dqACjvRR0NABRR2ooAKPWiigA7Ud6KO9ABSUtHagAzRRR60AHajNJWT4g8RWHhyyWe8Ls8jbIYYxl5G9AP6/wCIobsTKUYLmk7I16O1YnhzWb7W4Jp7vR5tNVWAjEzZaQeuCoIrb7UBCanHmWwUfhSfWl5zQUGaKO1HagA70UfWigA7UUdqDQAUlKKKACiig0AFA60UUAFHekooAUd6KO1JQAuaKTvS0AGTiijtRQAUc0UlAC9qOho7VxNzear4wvZrPRrlrDRoXMc9+g+edh1WL0A/vf86im7GdSpydLt9Dpr7XtJ0x9l9qVrbyHkJJKA35daqxeLvD07hU1qy3HgBpQufzqnY+APDdkmG09bmQ8tJcsZGY+p7fkBTb/4feGr6MqNOW2bGA9sxQj8Oh/EGl7xi3ibXSXpr+Z06urqGRgykcEHINL0rya70fxF8PJTfaVdPeaSDukiYcKP9te3+8v44Fde3iuPU/Aeo61pp2Tw20hKHkxSBSefXHX3FLntuXhazrVFRkuWfZ/5mymuWMmpnToZJJrhTiTyomdIjjOHcDap9ic1g6be6VeeLJbm9uoTqTgx2Fu5+ZIFyNyj+85DN67dtaHgqGCHwZpJhAzJbJLIe7SMMsSe5yTXEfFrTbXT2sNctP3F+0u1mTjdsXcr49V2gZ9CPQVnObjT5z2KGAo4jGfVm2t0v8S2b7Ly19T1ajnFRwMzwRu4wzKCR6Gn1uecLmiisLUdenS5ez0fTpNRu0IEhDCOGE+jue+OdoyfXGRQ3YmU1FXZu80c1yLt8QCS6p4eC9o8yk4+tMtfG0lpfx6f4m01tKnk4jn374JP+Bdv1x3IqeZGP1iKfvJr1R2PejmkyDyOlLVHQHajvRRQAUc0lLQAUUUd6ACgZpKUUAFBo/Cg0AHNJS0dqACk70tGaADtSUvaigA70UVV1G9GnadcXjQSzLBGZDHCAXYDk4BIyaG7DinJpIra+LiXSJbW0YrcXRFurjqgY4Zh7qu5vwq3Y2VvptlBZWsYjghQIijsBXO2+seI9YiinsdDtrS3cB4pr+5ySpH3giA9j3IrL1m91211/RNJbV2nuL2YmeKygWFUgHVstuYEdQc87SPSsnUS1sdVPL5SqNOSUrPrfRK72ul82jvQc9KO1eV+ANYj0r+35729nayF6sNvGd0rPIWkJ2qMksRgnA7EmvRNK13T9aWUWUpaSEhZoZI2jkjJ6blYAjPanTqqaT6lYzA1MNUlHdK2ttNUv8xzatpzao2kvcx/bDGH8h+CynPTPDdD0rjLTR4/DHj5bGBc6TrkMieSR8qOqliPpjOPZvauq17wxpniKFFvoSJY/DVTxnbJGfY/0kViJ4X8TWLKtj4raSFD8iXlssjL/AMDOT/KnK541aNRzT5b2d01v+NjIHhzxn4VaS28M3cF3pZYtFBcY3RZOSOcfz59KxZraZNeg1Hx1qsU80DAw6dbESyM2chdqgKoyB1+9gAmuxk8KeJNQOzU/Fs3kHrHaQCIn/gQP8wa1dD8H6N4fIks7XdcY5uJjvkP49B+AFZexT9PU9d5zjZp8kIxk95tLm/Dq++hljVvGOs86ZpEGmWx5E2ouS5Hsg+6fqDSr4c8WyfPP4yZW/uxWSYH6j+VdjSZzxW3L3PM+rp/HJv52/KxyyWXjDTE3LqdnrKDkxTw/Z3I9FdcjP1Fa+i6la6hassEDW0kDeXNayLteF+uCPfqCODnNadZk9l5ev2uoQqwaRGt59vRlwWUn/dIIH++adrbFKDg1yvTz1NPtVDV9Js9b02WxvY98Ug691PZgexFX6O3SmayipKz2OG8A6ldW89/4X1GTdc6a2IWPVos4H4DKkezAdq7mvPImVfjXMIcc2mJseuwH+i126anaSXRt0lzKDtI2nGfTOMZ/HsamO1jlwsrQcG9m19xc7Ud6KO9UdYlFLRQAelFFBoAKBR2ooAPajiig9aACiikoAXvRR36UAUAHaj8aKKACkxnOaWigCvc3Nvp9lJcTMsVvAhZm6BVArmfD1rI5vfFmoxGO7vIyYI3GDb2yjKr7E/ePvWT4n8U6Vd+IbfSLy4K6Vbyb7gLC8n2qZSNsS7QchWwW9wBWj4n8RTN4T1OSHSdQihe1dRczBIgu4bQdrNv7/3awHUi232PWp4StCEY2s6ltXppfbXq938vM5nwD4eu9U8GreW1/wDsr0ag88E5iEg/1XlnKnGerfpWrFqUWg+PLj+0L555Y9JggkKR5e5n38EIuSWI7DoD7ZrovA1kNO8EaXEy7C0Ambdxgvlzn/vqub8C2qa74m1rxbIu5HnaCzJGPlAALc/7IUf99Cs4x5VBLf8A4B2VcQqtXE1KnwK6W19ZaK9vJvy3sdVpPim01S+msXtruwvYUEpt7xAjtH/fGCQR+NW5dd0qGxubw6hbtBaqWmaOQPsx6gZOfauH/s1PGHxP1CadS2naVElq4ViBM3J2HHVclsj/AGRng0eJtL0KPxbpthBaW9tEbSd9TMCiNVttuAXx6MBg9iB7VftJWv52OZ4LDurGF2m4qTS1tpe1/Nbdm1ub9j4j1jXLc3uj6NELEkiOW+uTE02O6qqNge5NO/4S13Q2f9nvFrXnrb/Y5ZBtDMrMG3jqm1WOQM8YxmsnQPGVnZ6Tb28Wlaw2kWkYiGpy242bF4DED+HHcDjuOtSeGb6HxN401rVIog9jBHDbQSMOHZSzbh+fHsRRGpe1nqwqYRQ9pKdK0Y7avukk9d9dVo/QzT4s1/TPEOuaPfTwXVysKGxKQiNfNcxqgAznGZB1J+6earXlpDpmk6jeRSaiNZsJURdUaYn7ZcEjMYTdyuTjbjGPxqxd2ou/jnbjAxBbrM2fUIwH6la1fHUOnaHp83iKLSrZ9SBCLdMOY3PCuR0Yj1PoKzs2pNva5288IVaMIRs5xi3ayu9rPbR2d91rs3Y1r/xppOm366dI89zqG3L29nC0rL65A6fTrWtpup2mr2SXdnJvibI5UqQQcEEHkEHtXnvhNb3S/D2zR9GvLjW7wb7i8vYjDGjE5wzPhnAz/DnJye9Z3i3TbjwfpGh3H9ozNfi8lluZ4mKGQvh36Y4+QD/9dWq0kuZrQ5f7NozqqhCVpXsr63snd26K9rXdz1e5v7Oy2farqCDecJ5sgXcfQZ61V1bXtN0SBJb+6WLzDtjQAs8h9FUZJ/CvMvGlpI/hv+09TthJrOr3KR20RGTaRA7lRfcjAb1LGugvdDsvD2raFr+pajbpDYWi2couiSWKodrR4HLZzx6ZNV7WTbSXYzWX0YxhKc22+ZWS3aS0T13el7EenGw0fxbe+IdTlv4Evxthe7s2jSIMRwz5IHRQN23iurh0VUvPO84GPcGC7ecDaQM56AovQc45rM1PxX4e1Hwhqd5FeQXdqsDJJH0YlgQqlTggk9M1peE/OPhHSDOWMv2OLcW6/dHX3qoyXNZa9TzqmBhTpc/I4tSaafffrr6+qNntR3oorUwAUlLRigAoooNABQKMcUUAHFH1o5ooABRiiigA+lJ3paM0AHakpaQ0 ARrcQvO8CyoZUGWQMCyg9Miud1DU5tdvJtF0WZkWNtl9fx9IPVEPQyH/AMd6nnis7SvBmo2q3EM19BCLiV2uby2DfarpSxIUsf8AVjnB259iK66w0+00qyjs7G3jgt4xhY0GAP8A6/vWa5pb6HbJUKEm4S530009X+i+/sQ2uiadZWtjbwWkaR2Ofs/GTGSCCQeuSCcnvmuf+I0bXmg2ukIGLalfQ22V6qM7ifw212FVLzTrW+mtpp490lrJ5kLbiNjYxng88djTnC8XFGeHxDp141p6ta/PdfjqU/EFnez+GL2x0rYtzJAYYtzlAoPBwR0IGce+OlQeGNKk8P8Ag+0shDm4hgLyRqwOZTlmAPTqSPStCPU4ftgsrj9xdMMoj9JB6o3Rvp1HcDIq9T5VzcxmsTJ0fYra9/naxw2ibvBHgefUNWiJ1G4me4niQ5aSZzhUGM8njp7mq134P1K88Faq0rLJ4g1TZPcchR8pBEKnsABjk9e+K0/FbwL4s8Ki/YLYefK3zY2eeFHlbs/Vse9WLnxTd2eu3+nS6RIUhtWubWRJR/pO0LuXB+6ctj8KxtH4XstPwPUdetFfWIfFL336RlpFeStdpdLdijqY17xHph0ew0ttGs5U8qe4vChYR4wUjRCc8cZJHH5ixoOg6p4avE06w+xy6IzmWSWXIuASuCOOG+YDn047Con8dlbVXj09XnSOaa4i88p5SRbdw+ZAS+HGFKj61ZbxkFM80mnsmnwXS28t00oG3coIO3GcfMoP1qlGPNe+p5bzaLpulGyi+lnv3u9br1siOHw7fJ8S7jxA3k/YntPJUbzv3YXtjpwe9avijQ18R+HLvS2cRtMoMbn+FwcqfpkVjweNpri4jt10iVJGjj3hmY+XJJHvVSQmMYIBJIIyeDg1Fpvji5nj0yO404vLcQQSzyQFiqeaSFIG0+mSCRjoCxFO0EnHuZvNeacJqWsbJadtjSi1rW1tkt5PDd018q7WcTRC3LdN2/du29/u59q5vXNM1LWfGvhvT9QjaaG2V7q5njiKwk7shBnrjYq+uG966rQfELazc3MEtp9klhAYRu5LlSSATlQMcdVLD3rdocOZWbOrDZhGL9rSglo116prr2ucv4s0K71S+0XULSOOdtOufNe3kk2CQHHQ4IyCo61zl5Io8bLf+Nora2s4bUtp8TEywht3zZO3Bk4zjHpjpXa634k0vw/B5moXSo5GUiX5pH+i/belcnpWs+IPGuqrNabtL0OB/mcAF5sH7oJHX1xwOeTxSnBN6bkQzdUbUWuZ2aVtJJN3euy83a9tDM17RLvxtqaahZ6QYdMso8J5yeTLe/MCyqDgqCAQCcdffj0PRNSbVLDzzpt5p4VzGsN3GEcgY5wCcDt+HpitKjvVQp8rvfc1xGNdanGk42UdtXp39b9/BAo70UVocQd6Sl6UUAHcUUUGgBKUUUUAJS0UHrQAUUUdqACijvRQAdqKKKADvSetLSUALR3oo70AVb/T7TU7R7W9gWaFudrdiOhB6gjsRyK597XxJoJLadKNZsR0trp9twg9Fk6N/wRLueMueK+GdaifStegazkP37XUYimMd93QexyK1tI8P+H7a2lOnwRTRXEflu7SmcOn93LE/L7dK0r7TLHU4fJvrSG4j6hZUDY+melcrc/DLRjMZ9OnvdNm7G3myP1yf1qeXW9ri9ti4QdNPmi+l7fhszo20DRmtorZtKsjBE++OM26FUb1AxwferD6dYywzwyWdu8Vw2+ZGiUiRuOWGOTwOvoK4r/hDPFdpkWXjGd17CcMcfmzVj6i3|
            alt="Amarena Official Logo" 
            className="w-full h-full object-contain"
          />
  </div>
);

*/ const LogoOld = null;

// Modern Ticket Visual Component
const ModernTicket = ({ order, onDismiss }: { order: Order; onDismiss: () => void }) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.9, y: 20 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.9, y: 20 }}
    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto py-10"
    onClick={onDismiss}
  >
    <div 
      className="bg-white w-full max-w-sm rounded-[40px] overflow-hidden shadow-2xl relative"
      onClick={e => e.stopPropagation()}
    >
      {/* Decorative Ticket Top */}
      <div className="bg-amarena-red h-24 flex items-center justify-center relative">
        <button 
          onClick={onDismiss}
          className="absolute top-4 left-4 p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all flex items-center gap-1 pr-3"
        >
          <ChevronLeft size={18} />
          <span className="text-[10px] uppercase font-black tracking-widest">Voltar</span>
        </button>

        <div className="absolute -bottom-4 left-0 right-0 flex justify-around px-4">
           {Array.from({ length: 8 }).map((_, i) => (
             <div key={i} className="w-8 h-8 bg-white rounded-full -mb-4 shadow-inner" />
           ))}
        </div>
        <div className="text-white text-center">
           <h3 className="font-brand text-3xl">Amarena</h3>
           <p className="text-[10px] tracking-[0.3em] font-black opacity-80 uppercase">Recibo Digital</p>
        </div>
      </div>

      <div className="p-8 pt-10 text-stone-800">
        <div className="flex justify-between items-center mb-8">
          <div>
            <p className="text-[10px] font-black text-stone-300 uppercase tracking-widest">Senha do Pedido</p>
            <h4 className="text-4xl font-brand text-amarena-purple">#{order.id.slice(-4).toUpperCase()}</h4>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black text-stone-300 uppercase tracking-widest">Data</p>
            <p className="text-sm font-bold">{new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>
            <p className="text-[10px] font-medium text-stone-400">{new Date(order.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          <p className="text-[10px] font-black text-stone-300 uppercase tracking-widest border-b border-stone-100 pb-2">Itens</p>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 flex items-center justify-center bg-stone-100 rounded-lg text-xs font-bold text-stone-600">{item.quantity}x</span>
                <span className="font-bold text-sm text-stone-700">{item.name}</span>
              </div>
              <span className="font-bold text-sm text-stone-900 text-right">R$ {(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="bg-stone-50 rounded-3xl p-4 space-y-2 mb-8">
          <div className="flex justify-between text-xs font-bold text-stone-400">
            <span>Subtotal</span>
            <span>R$ {(order.total - (order.deliveryFee || 0)).toFixed(2)}</span>
          </div>
          {order.deliveryFee && order.deliveryFee > 0 && (
            <div className="flex justify-between text-xs font-bold text-stone-400">
              <span>Entrega</span>
              <span>R$ {order.deliveryFee.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-xl font-brand text-amarena-red pt-2 border-t border-stone-200/50">
            <span>Total</span>
            <span>R$ {order.total.toFixed(2)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-center gap-2 py-4 border-y border-dashed border-stone-200">
             <QrCode className="text-stone-300" size={32} />
             <div className="text-left">
                <p className="text-[9px] font-black text-stone-400 uppercase leading-none">Status Autêntico</p>
                <p className="text-xs font-bold text-green-500 uppercase">{
                  order.status === 'pending' ? 'Pedido Recebido' :
                  order.status === 'preparing' ? 'Em Preparação' :
                  order.status === 'shipped' ? 'Saiu para Entrega' :
                  'Pedido Concluído'
                }</p>
             </div>
          </div>
          
          <Button onClick={onDismiss} variant="orange" className="w-full rounded-2xl py-4 mt-2">
            Fechar Ticket
          </Button>
        </div>
      </div>
      
      {/* Decorative Bottom Circles */}
      <div className="absolute -bottom-4 left-0 right-0 flex justify-around px-4">
         {Array.from({ length: 8 }).map((_, i) => (
           <div key={i} className="w-8 h-8 bg-stone-900 rounded-full shadow-inner opacity-10" />
         ))}
      </div>
    </div>
  </motion.div>
);

const OrderHistory = ({ clientPhone, clientName, setCurrentScreen, setCart, setViewingTicket }: { clientPhone: string, clientName: string, setCurrentScreen: (screen: any) => void, setCart: (items: { name: string; price: number; quantity: number }[]) => void, setViewingTicket: (order: Order | null) => void }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (clientPhone) {
      setLoadingHistory(true); // eslint-disable-line react-hooks/set-state-in-effect
      axios.get(`/api/orders/user/${clientPhone}`)
        .then(res => setOrders(res.data))
        .catch(err => console.error("Error fetching history:", err))
        .finally(() => setLoadingHistory(false));
    }
  }, [clientPhone]);

  const repeatOrder = (order: Order) => {
    setCart(order.items);
    setCurrentScreen('checkout');
  };

  const getStatusProgress = (status: string) => {
    switch (status) {
      case 'pending': return 20;
      case 'preparing': return 50;
      case 'shipped': return 85;
      case 'completed': return 100;
      default: return 0;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Recebido';
      case 'preparing': return 'Preparando';
      case 'shipped': return 'Em Trânsito';
      case 'completed': return 'Concluído';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const activeOrders = orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled');
  const completedOrdersCount = orders.filter(o => o.status === 'completed').length;

  return (
    <div className="min-h-screen bg-stone-50 pb-24">
      <div className="bg-white p-6 text-stone-800 flex items-center justify-between sticky top-0 z-50 border-b border-stone-100 backdrop-blur-md bg-white/90">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentScreen('home')} className="p-2 hover:bg-stone-100 rounded-xl transition-all">
            <ChevronLeft />
          </button>
          <h2 className="text-xl font-brand tracking-tight">Meus Pedidos</h2>
        </div>
      </div>
      {/* Horizontal Status Bar / Loyalty Section */}
      {clientPhone && !loadingHistory && (
        <div className="relative group">
          <div className="w-full overflow-x-auto no-scrollbar py-4 flex gap-3 px-6 items-stretch">
            {/* Card 1: Loyalty Card */}
            <div className="min-w-[280px] shrink-0">
              <LoyaltyCard 
                completedOrders={completedOrdersCount} 
                clientName={clientName} 
              />
            </div>

            {/* Card 2: Status / Active Pedidos */}
            <div className="min-w-[240px] shrink-0 bg-white rounded-[28px] p-5 border border-stone-100 shadow-premium flex flex-col justify-between">
              <div>
                <h4 className="text-[9px] font-black text-stone-400 uppercase tracking-widest mb-1">Status Ativo</h4>
                <p className="text-xl font-brand text-stone-800">
                  {activeOrders.length > 0 ? `${activeOrders.length} em preparo` : 'Nenhum ativo'}
                </p>
              </div>
              <div className="mt-3 flex -space-x-1.5 min-h-[32px]">
                {activeOrders.length > 0 ? (
                  activeOrders.slice(0, 3).map((o, idx) => (
                    <div key={o.id} className="w-8 h-8 rounded-full bg-amarena-green border-2 border-white flex items-center justify-center text-white text-[9px] font-bold shadow-md" style={{ zIndex: 10 - idx }}>
                      #{o.id.slice(-3).toUpperCase()}
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 text-stone-300">
                    <IceCream size={16} />
                    <span className="text-[10px] font-bold">Tudo pronto!</span>
                  </div>
                )}
              </div>
              <p className="text-[9px] font-bold text-stone-400 mt-3 flex items-center gap-1 uppercase tracking-tight">
                {activeOrders.length > 0 ? 'Acompanhando' : 'Histórico Completo'}
              </p>
            </div>

            {/* Card 3: Promo / Gift */}
            <div className="min-w-[240px] shrink-0 bg-gradient-to-br from-amarena-orange to-amarena-dark-orange rounded-[28px] p-5 text-white shadow-premium flex flex-col justify-between">
              <div className="bg-white/20 w-8 h-8 rounded-xl flex items-center justify-center mb-3">
                <Star size={16} className="fill-white" />
              </div>
              <div>
                <p className="font-brand text-lg leading-tight">Brinde Surpresa?</p>
                <p className="text-[8px] font-bold opacity-80 uppercase tracking-widest mt-1">Complete 10 e peça seu prêmio.</p>
              </div>
            </div>
          </div>
          
          {/* Visual Hint for Scroll */}
          <div className="flex justify-center gap-1.5 pb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-amarena-purple/40" />
            <div className="w-1.5 h-1.5 rounded-full bg-stone-200" />
            <div className="w-1.5 h-1.5 rounded-full bg-stone-200" />
          </div>
        </div>
      )}

      <div className="p-4 pt-0 space-y-6 max-w-3xl mx-auto">
        <h3 className="px-2 text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] mb-2">Histórico de Atividade</h3>
        {loadingHistory ? (
          <div className="flex flex-col items-center py-20 gap-4">
            <div className="w-10 h-10 border-4 border-amarena-orange border-t-transparent rounded-full animate-spin" />
            <p className="text-stone-400 font-medium">Buscando seus pedidos...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[40px] shadow-sm border border-stone-100 p-10">
            <History size={48} className="mx-auto text-stone-200 mb-4" />
            <p className="text-stone-500 font-bold">Você ainda não fez nenhum pedido.</p>
            <p className="text-stone-300 text-sm mt-2">Que tal pedir um sorvete agora?</p>
            <Button onClick={() => setCurrentScreen('home')} className="mt-6 w-full" variant="orange">
               Ver Cardápio
            </Button>
          </div>
        ) : (
          orders.map(order => (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={order.id} 
              className="bg-white rounded-[32px] overflow-hidden shadow-premium border border-stone-100"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-black text-stone-800 text-lg uppercase">Senha #{order.id.slice(-4).toUpperCase()}</p>
                      <span className="text-[10px] bg-stone-100 text-stone-400 px-2 py-0.5 rounded-full font-bold">ID: {order.id.slice(-6)}</span>
                    </div>
                    <p className="text-xs text-stone-400 font-medium">{new Date(order.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    order.status === 'pending' ? 'bg-amber-100 text-amber-600' : 
                    order.status === 'preparing' ? 'bg-blue-100 text-blue-600' :
                    order.status === 'shipped' ? 'bg-purple-100 text-purple-600' :
                    order.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                  }`}>
                     {getStatusLabel(order.status)}
                  </div>
                </div>

                {/* Status Tracker */}
                {order.status !== 'cancelled' && (
                  <div className="mb-8">
                    <div className="flex justify-between mb-2 px-1">
                       <span className={`text-[9px] font-bold uppercase tracking-widest ${order.status === 'pending' || order.status === 'preparing' || order.status === 'shipped' || order.status === 'completed' ? 'text-amarena-green' : 'text-stone-300'}`}>Pedido</span>
                       <span className={`text-[9px] font-bold uppercase tracking-widest ${order.status === 'preparing' || order.status === 'shipped' || order.status === 'completed' ? 'text-amarena-green' : 'text-stone-300'}`}>Preparo</span>
                       <span className={`text-[9px] font-bold uppercase tracking-widest ${order.status === 'shipped' || order.status === 'completed' ? 'text-amarena-green' : 'text-stone-300'}`}>Entrega</span>
                       <span className={`text-[9px] font-bold uppercase tracking-widest ${order.status === 'completed' ? 'text-amarena-green' : 'text-stone-300'}`}>Fim</span>
                    </div>
                    <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden relative">
                       <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${getStatusProgress(order.status)}%` }}
                        className="h-full bg-amarena-green"
                       />
                       <div className="absolute top-0 left-0 w-full h-full flex justify-between px-0.5 items-center">
                          {[0, 1, 2, 3].map(i => (
                            <div key={i} className={`w-2 h-2 rounded-full border-2 border-stone-100 ${getStatusProgress(order.status) >= (i * 33) ? 'bg-amarena-green' : 'bg-stone-300'}`} />
                          ))}
                       </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2">
                  <p className="font-black text-amarena-red text-xl">R$ {order.total.toFixed(2)}</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => repeatOrder(order)}
                      className="text-amarena-green font-bold text-[10px] uppercase tracking-wider flex items-center gap-2 bg-amarena-green/5 px-4 py-2.5 rounded-full hover:bg-amarena-green/10 transition-all"
                    >
                      <RefreshCcw size={12} strokeWidth={3} /> Repetir
                    </button>
                    <button 
                      onClick={() => setViewingTicket(order)}
                      className="text-amarena-orange font-bold text-[10px] uppercase tracking-wider flex items-center gap-2 bg-amarena-orange/5 px-4 py-2.5 rounded-full hover:bg-amarena-orange/10 transition-all"
                    >
                      Ver Detalhes <ChevronLeft className="rotate-180" size={12} strokeWidth={3} />
                    </button>
                  </div>
                </div>

                {order.status === 'shipped' && (
                  <div className="mt-4 border-t border-stone-100 pt-4">
                     <OrderLiveTracker orderId={order.id} />
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

const Awning = () => (
  <div className="absolute bottom-0 left-0 right-0 flex translate-y-[50%] z-20 overflow-hidden pointer-events-none">
    {Array.from({ length: 15 }).map((_, i) => (
      <div 
        key={i} 
        className={`flex-1 h-8 rounded-b-full shadow-sm ${i % 2 === 0 ? 'bg-awning-mint' : 'bg-awning-cream'}`}
      />
    ))}
  </div>
);

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1 }
};

const Button = ({ children, onClick, variant = 'primary', className = '', loading = false, disabled = false }: { children: React.ReactNode, onClick?: () => void, variant?: string, className?: string, loading?: boolean, disabled?: boolean }) => {
  const variants: Record<string, string> = {
    primary: 'bg-amarena-red text-white hover:bg-amarena-red/90 shadow-lg shadow-amarena-red/20',
    secondary: 'bg-amarena-green text-white hover:bg-amarena-green/90 shadow-lg shadow-amarena-green/20',
    purple: 'bg-amarena-purple text-white hover:bg-amarena-purple/90 shadow-lg shadow-amarena-purple/20',
    orange: 'bg-amarena-orange text-white hover:bg-amarena-orange/90 shadow-lg shadow-amarena-orange/20',
    outline: 'border-2 border-stone-200 text-stone-600 hover:bg-stone-50 hover:border-stone-300',
    ghost: 'text-stone-400 hover:text-amarena-red transition-colors'
  };

  return (
    <motion.button 
      whileTap={{ scale: 0.96 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      disabled={loading || disabled}
      className={`px-6 py-3 rounded-2xl font-semibold transition-all flex items-center justify-center gap-2 ${variants[variant]} ${className} ${loading || disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </motion.button>
  );
};

// Ticket component for printing
const OrderTicket = ({ order }: { order: Order | null }) => {
  if (!order) return null;
  return (
    <div className="print-only p-8 text-black font-mono w-[80mm] mx-auto bg-white">
      <div className="text-center border-b border-black pb-4 mb-4">
        <h2 className="text-xl font-bold uppercase">Amarena Sorvetes</h2>
        <p className="text-xs uppercase">Passos - MG</p>
        <p className="text-xs mt-1">--------------------------------</p>
      </div>
      <div className="mb-4">
        <p className="text-sm font-bold uppercase">Pedido: #{order.id.slice(-6)}</p>
        <p className="text-xs uppercase">Data: {new Date(order.createdAt).toLocaleString('pt-BR')}</p>
        {order.clientInfo && (
          <div className="mt-2 pt-2 border-t border-black">
             <p className="text-[10px] font-bold uppercase">{order.clientInfo.deliveryType === 'delivery' ? 'ENTREGA' : 'RETIRADA'}</p>
             <p className="text-sm font-bold uppercase">{order.clientInfo.name}</p>
             {order.clientInfo.deliveryType === 'delivery' && (
               <p className="text-sm uppercase font-bold">{order.clientInfo.address}</p>
             )}
             <p className="text-xs uppercase">Tel: {order.clientInfo.phone}</p>
          </div>
        )}
        <p className="text-xs mt-1">--------------------------------</p>
      </div>
      <div className="mb-4">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between text-xs items-start mb-1">
            <span className="flex-1 uppercase">{item.quantity}x {item.name}</span>
            <span>R$ {(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-black pt-4">
        {order.deliveryFee && order.deliveryFee > 0 && (
          <div className="flex justify-between text-xs mb-2">
            <span className="uppercase">Taxa de Entrega</span>
            <span>R$ {order.deliveryFee.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm">
          <span className="uppercase">Total</span>
          <span>R$ {order.total.toFixed(2)}</span>
        </div>
        <p className="text-xs mt-1 uppercase">Pagamento: {order.paymentMethod}</p>
      </div>
      <div className="text-center mt-8 text-[10px] uppercase">
        <p>Obrigado pela preferência!</p>
        <p>Amarena Sorvetes</p>
      </div>
    </div>
  );
};

const ProductSkeleton = () => (
  <div className="bg-white p-5 rounded-[32px] shadow-sm border border-stone-100 flex items-center justify-between gap-4 animate-pulse">
    <div className="flex items-center gap-4 w-full">
      <div className="w-20 h-20 bg-stone-100 rounded-[24px] flex-shrink-0"></div>
      <div className="flex flex-col flex-1 gap-2">
        <div className="h-4 bg-stone-100 rounded-md w-3/4"></div>
        <div className="h-3 bg-stone-100 rounded-md w-1/2"></div>
      </div>
    </div>
    <div className="flex flex-col items-end gap-2 shrink-0">
      <div className="h-4 bg-stone-100 rounded-md w-16"></div>
      <div className="w-10 h-10 bg-stone-100 rounded-[14px]"></div>
    </div>
  </div>
);

const SplashScreen = () => (
  <div className="fixed inset-0 z-[100] bg-white/90 flex flex-col items-center justify-center backdrop-blur-sm">
    <motion.div 
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="flex flex-col items-center"
    >
      <div className="w-48 h-48 mb-8 relative">
        <img src="/Logo.png" alt="Logo" className="w-full h-full object-contain animate-pulse" />
        <div className="absolute inset-0 bg-white/20 blur-xl animate-pulse" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-2">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
              className="w-3 h-3 bg-amarena-red rounded-full"
            />
          ))}
        </div>
        <p className="text-[10px] uppercase font-black tracking-[0.2em] text-stone-300 mt-4">Amarena Premium</p>
      </div>
    </motion.div>
  </div>
);

// --- Loyalty Card Component ---
const LoyaltyCard = ({ completedOrders, clientName }: { completedOrders: number, clientName: string }) => {
  const points = completedOrders % 10;
  const rewards = Math.floor(completedOrders / 10);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-sm mx-auto bg-gradient-to-br from-amarena-purple to-amarena-dark-purple p-4 rounded-[28px] shadow-xl relative overflow-hidden border border-white/10"
    >
      <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
        <Star size={80} className="text-white rotate-12" />
      </div>
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-white font-brand text-lg">Cartão Fidelidade</h3>
            <p className="text-white/60 text-[9px] font-black uppercase tracking-widest mt-0.5">Olá, {clientName || 'Cliente Amarena'}</p>
          </div>
          <div className="bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/20">
            <span className="text-white text-[8px] font-black uppercase tracking-widest">{rewards > 0 ? `${rewards} Brinde(s)` : 'Fidelidade'}</span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 mb-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div 
              key={i} 
              className={`aspect-square rounded-xl flex items-center justify-center border transition-all duration-500 ${
                i < points 
                ? 'bg-amarena-red border-white/40 shadow-[0_0_10px_rgba(227,26,42,0.4)]' 
                : 'bg-white/5 border-white/10'
              }`}
            >
              {i < points ? (
                <Star size={16} className="text-white fill-white animate-pulse" />
              ) : (
                <IceCream size={12} className="text-white/20" />
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-between items-end">
          <div className="flex-1">
             <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                   initial={{ width: 0 }}
                   animate={{ width: `${(points / 10) * 100}%` }}
                   className="h-full bg-amarena-green"
                />
             </div>
             <p className="text-white/50 text-[9px] font-bold mt-1.5">
               {10 - points} para ganhar!
             </p>
          </div>
          <div className="ml-4 flex flex-col items-end">
             <p className="text-white font-black text-xl leading-none">{points}<span className="text-xs opacity-50">/10</span></p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// --- App ---

type AppSettings = {
  isStoreOpen?: boolean;
  acai?: Record<string, number>;
  milkshake?: Record<string, number>;
  potePersonalizado?: Record<string, number>;
  acaiAddons?: string[];
  acaiLaranjas?: string[];
  acaiVerdes?: string[];
  acaiDisabledSizes?: string[];
  milkshakeAddons?: string[];
  milkshakeDisabledSizes?: string[];
  deliveryFee?: number;
  deliveryTime?: string;
  isKitchenPaused?: boolean;
  activePromotionTitle?: string;
  activePromotionBody?: string;
  activePromotionImage?: string;
  saiposUnavailableFlavors?: string[];
  saiposLastSyncAt?: string;
  saiposLastSyncSummary?: string;
};

export default function App() {
  const getInitialScreen = () => {
    const path = window.location.pathname;
    if (path === '/admin') return 'admin';
    if (path === '/success') return 'success';
    const hash = window.location.hash.replace('#', '');
    const validScreens = ['home', 'sorvete', 'picole', 'potes', 'acai', 'promos', 'milkshake', 'potePersonalizado', 'whatsapp', 'admin', 'checkout', 'success', 'history'];
    if (validScreens.includes(hash)) return hash as any;
    return 'home';
  };

  const [currentScreen, _setCurrentScreen] = useState<'home' | 'sorvete' | 'picole' | 'potes' | 'acai' | 'promos' | 'milkshake' | 'potePersonalizado' | 'whatsapp' | 'admin' | 'checkout' | 'success' | 'history'>(getInitialScreen());

  const setCurrentScreen = (screen: typeof currentScreen) => {
    _setCurrentScreen(screen);
    const hash = screen === 'home' ? '' : `#${screen}`;
    const newUrl = screen === 'home' ? '/' : (hash || window.location.pathname);
    if (window.location.hash !== hash || window.location.pathname !== newUrl) {
      window.history.pushState({ screen }, '', newUrl);
    }
    // Also scroll to top on screen change
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    // Set initial state so the very first back button works if we pushed things
    window.history.replaceState({ screen: currentScreen }, '', window.location.hash || window.location.pathname);

    const handlePopState = (event: PopStateEvent) => {
      // If modal is open, just close it and don't change screen (unless state says otherwise)
      setShowPromoModal(false);
      
      if (event.state && event.state.screen) {
        _setCurrentScreen(event.state.screen);
      } else {
        const path = window.location.pathname;
        const hash = window.location.hash.replace('#', '');
        const validScreens = ['home', 'sorvete', 'picole', 'potes', 'acai', 'promos', 'milkshake', 'potePersonalizado', 'whatsapp', 'admin', 'checkout', 'success', 'history'];
        
        if (path === '/admin') {
          _setCurrentScreen('admin');
        } else if (validScreens.includes(hash)) {
          _setCurrentScreen(hash as any);
        } else {
          _setCurrentScreen('home');
        }
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      oscillator.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.1); // C6
      
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.error("Audio play failed", e);
    }
  };

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem('amarena_products_cache');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(() => {
    try {
      const cached = localStorage.getItem('amarena_settings_cache');
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      // Não trava a tela com "fechada" vindo de cache antigo antes da API responder
      return { ...parsed, isStoreOpen: true };
    } catch { return null; }
  });
  const [, setClockTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(() => {
    return !localStorage.getItem('amarena_products_cache');
  });
  const [isFetchingProducts, setIsFetchingProducts] = useState(() => {
    return !localStorage.getItem('amarena_products_cache');
  });
  const [adminSection, setAdminSection] = useState<'dashboard' | 'products' | 'orders' | 'whatsapp' | 'addons' | 'settings' | 'delivery' | 'daily-closing'>('dashboard');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(!!localStorage.getItem('amarena_admin_token'));
  const [operatorName, setOperatorName] = useState('');
  const [ordersTab, setOrdersTab] = useState<'active' | 'completed' | 'archived'>('active');
  const [ordersSearchTerm, setOrdersSearchTerm] = useState('');
  const [closings, setClosings] = useState<any[]>([]);
  
  // Promotion State
  const [promoTitle, setPromoTitle] = useState('');
  const [promoBody, setPromoBody] = useState('');
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ src: string, alt: string } | null>(null);
  
  // New States for UX
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const [newVerdeInput, setNewVerdeInput] = useState('');
  const [newLaranjaInput, setNewLaranjaInput] = useState('');
  
  // Login State
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');

  // Checkout State
  const [cart, setCart] = useState<{ name: string, price: number, quantity: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'card_delivery' | 'pix' | 'cash' | null>('card_delivery');
  const [pixCopied, setPixCopied] = useState(false);
  const [changeFor, setChangeFor] = useState('');
  const [isTestMode, setIsTestMode] = useState(false);

  useEffect(() => {
    axios.get('/api/health').then(r => {
      if (r.data?.testMode === true) setIsTestMode(true);
    }).catch(() => {});
    // Direct routing for admin & standalone WhatsApp Chat window
    if (window.location.pathname === '/whatsapp' || window.location.hash === '#whatsapp') {
      setCurrentScreen('admin');
      setAdminSection('whatsapp');
    } else if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
      setCurrentScreen('admin');
    } else if (window.location.pathname === '/success' || window.location.hash === '#success') {
      setCurrentScreen('success');
    }
    
    const registerToken = async () => {
        // Only ask if we haven't successfully registered or been denied in this session
        if (localStorage.getItem('push_registered') === 'true') return;

        // Skip registration if not supported by the browser or if running inside an iframe (like the AI Studio preview environment)
        const isSupportedField = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;
        const inIframe = typeof window !== 'undefined' && window.self !== window.top;

        if (!isSupportedField) {
            console.info('Push notifications are not supported in this browser.');
            return;
        }

        if (inIframe) {
            console.info('Push notifications are bypassed inside the preview iframe environment.');
            return;
        }
        
        try {
            const token = await getToken(messaging, { vapidKey: 'BDJUqJ7PkeBSMALd7QZaRd5Lmvi1gQoUMDW49KPRBV83rLBjVUm3t0Aj4fE-jl5b-4voLAGmUHSEuZiqCTNbGgk' });
            if (token) {
                const savedClientInfo = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('amarena_client_info') || '{}') : {};
                await axios.post('/api/push-token', { token, phone: savedClientInfo.phone });
                localStorage.setItem('push_registered', 'true');
                localStorage.setItem('push_registered_phone', savedClientInfo.phone || '');
            }
        } catch (error) {
            console.warn('Handling push notifications registration (non-critical):', error);
            // If the user denied or blocked, we store that we tried so we don't spam
            if ((error as any).code === 'messaging/permission-blocked' || (error as any).message?.includes('denied')) {
                localStorage.setItem('push_registered', 'denied');
            }
        }
    };
    
    // Small delay to let the app load first
    const timer = setTimeout(registerToken, 2000);
    return () => clearTimeout(timer);
  }, []);
  // Load initial data from localStorage
  const savedClientInfo = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('amarena_client_info') || '{}') : {};

  // Checkout detail state
  const [clientName, setClientName] = useState(savedClientInfo.name || '');
  const [clientPhone, setClientPhone] = useState(savedClientInfo.phone || '');

  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [userOrders, setUserOrders] = useState<Order[]>([]);

  // Fetch logic for user-specific data
  const fetchUserOrders = async () => {
    if (!clientPhone) return;
    try {
      const res = await axios.get(`/api/orders/user/${clientPhone}`);
      setUserOrders(res.data);
    } catch (err) {
      console.error("Error fetching user history:", err);
    }
  };

  useEffect(() => {
    if (clientPhone) fetchUserOrders();
  }, [clientPhone]);

  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const [viewingTicket, setViewingTicket] = useState<Order | null>(null);

  // Milkshake State
  const [selectedMilkshakeSize, setSelectedMilkshakeSize] = useState<string | null>(null);
  const [milkshakeFlavorInput, setMilkshakeFlavorInput] = useState('');
  const [milkshakeAddons, setMilkshakeAddons] = useState<string[]>([]);
  const [milkshakeCategory, setMilkshakeCategory] = useState<'milkshake'>('milkshake');

  // Açaí selection state
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selections, setSelections] = useState<string[]>([]);
  
  // Pote Personalizado selection state
  const [selectedTubSize, setSelectedTubSize] = useState<string | null>(null);
  const [tubFlavors, setTubFlavors] = useState(['', '', '']);
  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState(savedClientInfo.address || '');
  const [addressNumber, setAddressNumber] = useState(savedClientInfo.number || '');
  const [apartment, setApartment] = useState(savedClientInfo.apartment || '');
  const [neighborhood, setNeighborhood] = useState(savedClientInfo.neighborhood || '');

  const saveClientData = async () => {
    const info = { name: clientName, phone: clientPhone, address, number: addressNumber, neighborhood, apartment };
    localStorage.setItem('amarena_client_info', JSON.stringify(info));
    
    // Attempt to update the push token association with the new phone
    try {
      if (clientPhone && localStorage.getItem('push_registered_phone') !== clientPhone) {
        const token = await getToken(messaging, { vapidKey: 'BDJUqJ7PkeBSMALd7QZaRd5Lmvi1gQoUMDW49KPRBV83rLBjVUm3t0Aj4fE-jl5b-4voLAGmUHSEuZiqCTNbGgk' }).catch(() => null);
        if (token) {
          await axios.post('/api/push-token', { token, phone: clientPhone });
          localStorage.setItem('push_registered_phone', clientPhone);
        }
      }
    } catch (e) {
      console.warn("Failed to update push token with phone:", e);
    }
  };

  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: '', visible: false }), 2000);
  };

  const isStoreOpenNow = () => {
    try {
      // No modo teste (localhost:3001 / Render), permite testar pedidos 24h respeitando apenas o botão LOJA ABERTA/FECHADA
      if (isTestMode) {
        return settings?.isStoreOpen ?? true;
      }
      const now = new Date();
      // Horário oficial de Brasília (UTC-3, sem horário de verão)
      const brHour = (now.getUTCHours() - 3 + 24) % 24;

      // Regra oficial automatizada: Abre às 12:00 e fecha pontualmente às 21:00
      const isWithinDeliveryHours = brHour >= 12 && brHour < 21;

      // Se estiver fora do horário das 12h às 21h, SEMPRE está fechada automaticamente
      if (!isWithinDeliveryHours) {
        return false;
      }

      // Se estiver no horário permitido, respeita caso o admin pause manualmente
      return settings?.isStoreOpen ?? true;
    } catch (e) {
      return settings?.isStoreOpen ?? true;
    }
  };

  const isStoreOpen = isStoreOpenNow();

  const isKitchenPrepItem = (name: string) => /a[cç]a[ií]|milk\s*shake|sundae/i.test(String(name || ''));

  const addToCart = (item: { name: string, price: number, quantity: number }) => {
    if (!isStoreOpen) {
      alert("Desculpe, o delivery está fechado no momento. Nosso horário de funcionamento é das 12h às 21h.");
      return;
    }
    if (settings?.isKitchenPaused && isKitchenPrepItem(item.name)) {
      alert("Açaí e Milkshake estão pausados por alguns minutinhos por alta demanda na cozinha! Sorvetes, Picolés e Monte seu Pote estão liberados normalmente.");
      return;
    }
    setCart(prev => [...prev, item]);
    showToast(`${item.name} adicionado!`);
  };

  // Admin Hold State
  const [adminHoldProgress, setAdminHoldProgress] = useState(0);
  const holdTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Product Management State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);
  const productFormRef = React.useRef<HTMLDivElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  const productCategories = ['acai', 'sorvete', 'milkshake', 'picole', 'promos', 'potes', 'potePersonalizado', 'addon'] as const;
  const picoleSubcategories = [
    { id: 'frutas', label: 'Frutas' },
    { id: 'leite', label: 'Leite' },
    { id: 'especial', label: 'Especial' },
    { id: 'gourmet', label: 'Gourmet' }
  ] as const;

  const [currentPicoleSub, setCurrentPicoleSub] = useState<Product['subcategory']>('frutas');

  const preloadImages = (productList: Product[]) => {
    productList.forEach(product => {
      if (product.image) {
        const img = new Image();
        img.src = product.image;
      }
    });
  };

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400;
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.5));
        };
      };
    });
  };

  const resizePromoImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
      };
    });
  };

  const handleImageUpload = async (file: File) => {
    try {
      const resized = await resizeImage(file);
      setEditingProduct(prev => ({ ...prev, image: resized }));
    } catch (err) {
      console.error("Erro no processamento da imagem", err);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get('/api/products', { params: { _t: Date.now() } });
      setProducts(prev => {
        if (JSON.stringify(prev) === JSON.stringify(res.data)) return prev;
        preloadImages(res.data);
        try { localStorage.setItem('amarena_products_cache', JSON.stringify(res.data)); } catch {}
        return res.data;
      });
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setIsFetchingProducts(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await axios.get('/api/admin/orders', {
        headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
      });
      const newOrders = res.data;
      
      // Check for new orders
      if (knownOrderIdsRef.current.size > 0 && isAdminLoggedIn) {
        let hasNew = false;
        newOrders.forEach((o: any) => {
          if (!knownOrderIdsRef.current.has(o.id)) {
            hasNew = true;
          }
        });
        if (hasNew) {
          playNotificationSound();
        }
      }
      
      // Update known IDs
      newOrders.forEach((o: any) => knownOrderIdsRef.current.add(o.id));
      
      setOrders(prev => JSON.stringify(prev) === JSON.stringify(newOrders) ? prev : newOrders);
    } catch (err) {
      console.error("Error fetching orders:", err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/settings', { params: { _t: Date.now() } });
      setSettings(prev => {
        if (JSON.stringify(prev) === JSON.stringify(res.data)) return prev;
        try { localStorage.setItem('amarena_settings_cache', JSON.stringify(res.data)); } catch {}
        return res.data;
      });
    } catch (err) {
      console.error("Error fetching settings:", err);
    }
  };

  const fetchClosings = async () => {
    try {
      const res = await axios.get('/api/daily-closings', {
        headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
      });
      setClosings(prev => JSON.stringify(prev) === JSON.stringify(res.data) ? prev : res.data);
    } catch (err) {
      console.error("Error fetching closings:", err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const load = () => {
      if (!isMounted) return;
      fetchProducts();
      fetchSettings();
      if (isAdminLoggedIn) {
        fetchOrders();
        fetchClosings();
      }
      setTimeout(() => setIsInitialLoading(false), 800); // Fast perceived loading
    };
    load();

    // Auto-refresh orders every 5s (keep products out of 5s loop to avoid 1.6MB lag spikes while editing)
    const intervalId = setInterval(() => {
      if (isAdminLoggedIn) {
        fetchOrders();
      }
    }, 5000);

    const slowIntervalId = setInterval(() => {
      setClockTick(t => t + 1);
      fetchSettings();
      if (!isAdminLoggedIn) {
        fetchProducts();
      } else {
        fetchClosings();
      }
    }, 30000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && isAdminLoggedIn) {
        fetchOrders();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
       isMounted = false;
       clearInterval(intervalId);
       clearInterval(slowIntervalId);
       document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isAdminLoggedIn]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await axios.post('/api/admin/login', { username: adminUser, password: adminPass });
      localStorage.setItem('amarena_admin_token', res.data.token);
      setIsAdminLoggedIn(true);
    } catch {
      alert("Credenciais incorretas!");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('amarena_admin_token');
    setIsAdminLoggedIn(false);
    setCurrentScreen('home');
  };

  const startEditingProduct = (p: Product) => {
    const normalizedId = p.id || (p as any)._id;
    setEditingProduct({
      ...p,
      id: normalizedId,
      category: p.category || 'sorvete',
      price: typeof p.price === 'number' ? p.price : Number(p.price) || 0,
      active: p.active ?? true
    });
    showToast(`Editando: ${p.name}`);
    setTimeout(() => {
      productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('amarena_admin_token');
      const productId = editingProduct?.id || (editingProduct as any)?._id;
      const payload = {
        ...editingProduct,
        category: editingProduct?.category || 'sorvete',
        price: Number(editingProduct?.price) || 0,
        active: editingProduct?.active ?? true
      };
      
      let response;
      if (productId) {
        response = await axios.put(`/api/products/${productId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        response = await axios.post('/api/products', payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      if (response.status === 200 || response.status === 201) {
        setEditingProduct(null);
        await fetchProducts();
        showToast(productId ? "Produto atualizado com sucesso!" : "Produto criado com sucesso!");
      } else {
        throw new Error(`Erro do servidor: ${response.status} - ${JSON.stringify(response.data)}`);
      }
    } catch (err: any) {
      console.error("DEBUG ERR:", err);
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        showToast("Sessão expirada! Saia e entre novamente no Admin.");
      } else {
        const errorMessage = err?.response?.data?.error || (err instanceof Error ? err.message : "Erro ao salvar produto.");
        showToast(`Erro ao salvar: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = (productOrId: Product | string) => {
    const prod = typeof productOrId === 'string'
      ? products.find(item => (item.id || (item as any)._id) === productOrId) || { id: productOrId, name: 'este produto', category: 'sorvete', price: 0 } as Product
      : productOrId;
    setProductToDelete(prod);
  };

  const toggleProductActive = async (p: Product) => {
    const targetId = p.id || (p as any)._id;
    const prevActive = p.active ?? true;
    const nextActive = !prevActive;

    // Atualização otimista imediata na tela
    setProducts(prev => {
      const updated = prev.map(item =>
        (item.id || (item as any)._id) === targetId ? { ...item, active: nextActive } : item
      );
      try { localStorage.setItem('amarena_products_cache', JSON.stringify(updated)); } catch {}
      return updated;
    });

    try {
      const token = localStorage.getItem('amarena_admin_token');
      await axios.put(`/api/products/${targetId}`, {
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        price: p.price,
        description: p.description,
        image: p.image,
        active: nextActive
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(nextActive ? `${p.name} agora está Disponível!` : `${p.name} marcado como Indisponível!`);
    } catch (err: any) {
      console.error("Erro ao alterar status do produto:", err);
      // Reverte estado se falhar no servidor
      setProducts(prev => prev.map(item =>
        (item.id || (item as any)._id) === targetId ? { ...item, active: prevActive } : item
      ));
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        showToast("Sessão expirada! Saia e entre novamente no Admin.");
      } else {
        showToast("Erro ao alterar status do produto. Tente novamente.");
      }
    }
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    const targetId = productToDelete.id || (productToDelete as any)._id;
    try {
      setIsDeletingProduct(true);
      const token = localStorage.getItem('amarena_admin_token');
      await axios.delete(`/api/products/${targetId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProducts(prev => prev.filter(item => (item.id || (item as any)._id) !== targetId));
      if ((editingProduct?.id || (editingProduct as any)?._id) === targetId) {
        setEditingProduct(null);
      }
      setProductToDelete(null);
      showToast("Produto excluído com sucesso!");
      fetchProducts();
    } catch (err: any) {
      console.error("Erro ao excluir produto:", err);
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        showToast("Sessão expirada! Faça login novamente no Admin.");
      } else {
        showToast("Erro ao excluir produto. Tente novamente.");
      }
    } finally {
      setIsDeletingProduct(false);
    }
  };

  const startAdminHold = () => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    setAdminHoldProgress(0);
    const startTime = Date.now();
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / 2000) * 100, 100);
      setAdminHoldProgress(progress);
      if (progress >= 100) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setCurrentScreen('admin');
        setAdminHoldProgress(0);
      }
    }, 50);
  };

  const cancelAdminHold = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setAdminHoldProgress(0);
  };

  const handlePrint = (order: Order) => {
    setPrintOrder(order);
    setTimeout(() => {
      window.print();
      // After print, user often wants to refresh or move back to orders
      setPrintOrder(null);
    }, 100);
  };

  const menuItems = [
    { id: 'sorvete', label: 'Sorvetes', icon: <IceCream />, color: 'bg-amarena-red' },
    { id: 'acai', label: 'Açaí', icon: <Soup />, color: 'bg-amarena-purple' },
    { id: 'picole', label: 'Picolés', icon: <IceCream />, color: 'bg-amarena-red' },
    { id: 'promos', label: 'Promoções', icon: <ShoppingBag />, color: 'bg-amarena-red' },
    { id: 'milkshake', label: 'Milkshake', icon: <CupSoda />, color: 'bg-amarena-red' },
    { id: 'potePersonalizado', label: 'Monte seu Pote', icon: <IceCream />, color: 'bg-amarena-orange' },
    { id: 'whatsapp', label: 'WhatsApp', icon: <MessageCircle />, color: 'bg-amarena-green' },
    { id: 'history', label: 'Meus Pedidos', icon: <History />, color: 'bg-stone-500' },
  ];

  const acaiSizes = [
    { id: '300', label: '300ml (Copo)', price: settings?.acai?.['300'] || 25.90, rules: '3 verdes + 1 laranja', icon: <CupSoda /> },
    { id: '400', label: '400ml (Copo)', price: settings?.acai?.['400'] || 30.90, rules: '3 verdes + 1 laranja', icon: <CupSoda /> },
    { id: '500', label: '500ml (Copo)', price: settings?.acai?.['500'] || 36.90, rules: '3 verdes + 1 laranja', icon: <CupSoda /> },
    { id: '700', label: '700ml (Copo)', price: settings?.acai?.['700'] || 44.90, rules: '3 verdes + 1 laranja', icon: <CupSoda /> },
    { id: 'M500', label: 'Tigela M (500ml)', price: settings?.acai?.['M500'] || 39.90, rules: '3 verdes + 2 laranjas', icon: <Soup /> },
    { id: 'G800', label: 'Tigela G (800ml)', price: settings?.acai?.['G800'] || 48.90, rules: '3 verdes + 2 laranjas', icon: <Soup /> },
  ];

  const defaultLaranjas = [
    'Bis',
    'Bolacha Oreo triturada',
    'Bombom Ouro Branco',
    'Bombom Sonho de Valsa',
    'Brigadeiro cremoso',
    'Castanha de caju',
    'Cereja',
    'Disquete',
    'Gotas de chocolate',
    'Morango',
    'Mousse de chocolate',
    'Mousse de maracujá',
    'Mousse de Ninho',
    'Ovomaltine',
    'Power Bol'
  ];

  const defaultVerdes = [
    'Amendoim',
    'Banana',
    'Beijinho cremoso',
    'Chantilly',
    'Cobertura de chocolate',
    'Cobertura de morango',
    'Granola',
    'Leite condensado',
    'Leite em pó',
    'Mel',
    'Paçoca',
    'Polpa de morango',
    'Sorvete de Creme',
    'Sorvete de Ninho trufado',
    'Sorvete de Nutella',
    'Sucrilhos',
    'Uva'
  ];

  const acaiOptions = {
    laranjas: settings?.acaiLaranjas && settings.acaiLaranjas.length > 0 ? settings.acaiLaranjas : defaultLaranjas,
    verdes: settings?.acaiVerdes && settings.acaiVerdes.length > 0 ? settings.acaiVerdes : defaultVerdes
  };

  const paidAddons = [
    { name: 'Creme de ninho', price: 4.50 },
    { name: 'Creme de Pistache', price: 5.00 },
    { name: 'Kinder Bueno', price: 5.50 },
    { name: 'Creme de Valsa', price: 5.50 },
    { name: 'Kit Kat', price: 5.00 },
    { name: 'Nutella (Calda Pura)', price: 5.00 }
  ];

  const milkshakeSizes = [
    { id: '300', label: '300ml', price: settings?.milkshake?.['300'] || 21.90 },
    { id: '400', label: '400ml', price: settings?.milkshake?.['400'] || 25.90 },
    { id: '500', label: '500ml', price: settings?.milkshake?.['500'] || 28.90 },
    { id: '700', label: '700ml', price: settings?.milkshake?.['700'] || 35.90 },
  ];

  /* REMOVED: sundaeSizes */

  const milkshakeOptions = [
    { name: 'Chantilly', price: 2.00 },
    { name: 'Creme de Ninho', price: 4.00 },
    { name: 'Nutella', price: 5.00 },
    { name: 'Ovomaltine', price: 3.50 }
  ];

  const tubSizes = [
    { id: '1L', label: '1 Litro', price: settings?.potePersonalizado?.['1L'] || 40.0 },
    { id: '1.5L', label: '1,5 Litros', price: settings?.potePersonalizado?.['1.5L'] || 50.0 },
    { id: '2L', label: '2 Litros', price: settings?.potePersonalizado?.['2L'] || 60.60 },
  ];

  const renderScreen = () => {
    switch(currentScreen) {
      case 'home':
        return (
          <div className="flex flex-col items-center no-print bg-[#fff9f5]/50 min-h-screen">
      {/* Header */}
      <header className="relative w-full bg-amarena-dark-red pt-8 pb-12 px-6 shadow-[0_10px_30px_rgba(150,18,29,0.3)] mb-8 overflow-visible border-b border-white/5">
        <div className="flex items-start max-w-3xl mx-auto relative z-30 w-full">
          <Logo />
          <button 
            onClick={() => setCurrentScreen('checkout')}
            className="absolute bottom-1 right-0 bg-amarena-dark-red p-4 rounded-full text-white hover:bg-amarena-red transition-all shadow-[0_8px_20px_rgba(0,0,0,0.3)] border-[3px] border-white/20 active:scale-90 z-50 flex items-center justify-center transform hover:-translate-y-1"
          >
            <ShoppingCart size={24} />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-amarena-green text-white text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-amarena-dark-red shadow-lg animate-bounce">
                {cart.length}
              </span>
            )}
          </button>
        </div>
        
        {/* Luxury Gloss Reflection Overlay */}
        <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-tr from-white/5 via-white/10 to-transparent pointer-events-none opacity-40" />
        
        {/* Toldo/Awning effect */}
        <Awning />
      </header>
            
            {/* Store Closed Notice */}
            {!isStoreOpen && (
              <div className="w-full px-5 max-w-3xl mb-6 sticky top-2 z-[60]">
                 <div className="bg-amarena-red text-white p-4 rounded-2xl shadow-xl flex items-center gap-4 animate-bounce">
                    <div className="bg-white/20 p-2 rounded-xl">
                       <X size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-sm uppercase tracking-widest leading-none mb-1">Loja Fechada no momento</p>
                      <p className="text-[10px] opacity-90 font-medium">Nosso horário de Delivery é todos os dias das 12:00 às 21:00.</p>
                    </div>
                 </div>
              </div>
            )}

            {/* Kitchen Paused Banner - Home */}
            {isStoreOpen && settings?.isKitchenPaused && (
              <div className="w-full px-5 max-w-3xl mb-4 sticky top-2 z-[60]">
                <div className="bg-amber-500 text-white p-4 rounded-2xl shadow-xl flex items-center gap-3">
                  <span className="text-2xl">⏳</span>
                  <div>
                    <p className="font-black text-sm uppercase tracking-wide leading-tight">Açaí e Milkshake pausados (alta demanda)</p>
                    <p className="text-xs opacity-95 font-medium">Sorvetes, Picolés e Monte seu Pote continuam liberados normalmente! 🍦</p>
                  </div>
                </div>
              </div>
            )}

            {/* Delivery Time Pill - Home */}
            {isStoreOpen && !settings?.isKitchenPaused && (
              <div className="w-full px-5 max-w-3xl mb-3 flex justify-center">
                <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full bg-white border border-stone-100 shadow-sm text-xs font-bold text-stone-700">
                  <span className="w-2 h-2 rounded-full bg-amarena-green animate-pulse" />
                  <span>⏱️ Entrega estimada: <strong className="text-amarena-dark-red">{settings?.deliveryTime || '30 a 50 min'}</strong></span>
                  <span className="text-stone-300">•</span>
                  <span className="text-stone-500">Taxa R$ {Number(settings?.deliveryFee ?? 10).toFixed(2).replace('.', ',')}</span>
                </div>
              </div>
            )}

            {/* Search Bar - Home */}
            <div className="w-full px-5 max-w-3xl mb-6 sticky top-2 z-40">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-stone-400 group-focus-within:text-amarena-red transition-colors">
                  <Sliders size={18} />
                </div>
                <input 
                  type="text"
                  placeholder="O que você deseja hoje?"
                  className="w-full pl-12 pr-12 py-4 bg-white rounded-2xl shadow-sm border border-stone-100 focus:outline-none focus:ring-2 focus:ring-amarena-red/20 focus:border-amarena-red transition-all font-medium text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-stone-400 hover:text-amarena-red transition-colors"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>
            
            {searchQuery.trim() ? (
              <div className="w-full px-5 max-w-3xl space-y-4 mb-10 overflow-visible">
                <div className="flex justify-between items-center px-2 mb-2">
                  <h3 className="text-xl font-display font-bold text-stone-800 uppercase tracking-tight">Resultados</h3>
                  <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">{products.filter(p => (p.active ?? true) && p.name.toLowerCase().includes(searchQuery.toLowerCase())).length} itens</span>
                </div>
                {isFetchingProducts ? (
                  <div className="py-12 space-y-4">
                    <ProductSkeleton />
                    <ProductSkeleton />
                    <ProductSkeleton />
                  </div>
                ) : products
                  .filter(p => (p.active ?? true) && (p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.description?.toLowerCase().includes(searchQuery.toLowerCase())))
                  .length === 0 ? (
                    <div className="py-12 text-center text-stone-400 bg-white rounded-[32px] border border-dashed border-stone-200">
                      <Package size={40} className="mx-auto mb-3 opacity-10" />
                      Nenhum produto encontrado.
                    </div>
                  ) : (
                    products
                      .filter(p => (p.active ?? true) && (p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.description?.toLowerCase().includes(searchQuery.toLowerCase())))
                      .map(product => (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          key={product.id} 
                          className="bg-white p-4 rounded-[32px] shadow-sm border border-stone-100 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-stone-50 rounded-[20px] overflow-hidden flex-shrink-0 border border-stone-50">
                                {product.image ? (
                                  <img 
                                    src={product.image} 
                                    alt={product.name} 
                                    className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform duration-300" 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedImage({ src: product.image!, alt: product.name });
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-stone-200">
                                    <IceCream size={24} />
                                  </div>
                                )}
                            </div>
                            <div>
                              <h4 className="font-bold text-stone-800 text-sm leading-tight">{product.name}</h4>
                              <p className="text-[9px] text-stone-400 uppercase font-black tracking-widest mt-1 opacity-60">{product.category}</p>
                              <p className="text-amarena-red font-black text-sm mt-1">R$ {product.price.toFixed(2)}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => addToCart({ name: product.name, price: product.price, quantity: 1 })}
                            className="bg-amarena-red p-4 rounded-2xl text-white shadow-xl shadow-amarena-red/10 active:scale-90 transition-all"
                          >
                            <ShoppingCart size={18} />
                          </button>
                        </motion.div>
                      ))
                  )
                }
              </div>
            ) : (
              <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="grid grid-cols-2 gap-3 w-full px-5 max-w-3xl"
              >
                {menuItems.map((item) => {
                  const isPausedTile = settings?.isKitchenPaused === true && (item.id === 'acai' || item.id === 'milkshake');
                  return (
                  <motion.button
                    variants={itemVariants}
                    key={item.id}
                    whileHover={isPausedTile ? {} : { 
                      scale: 1.05, 
                      y: -4,
                      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)" 
                    }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      if (item.id === 'whatsapp') {
                        window.open('https://wa.me/5535998471089?text=Ol%C3%A1%21+Vim+pelo+aplicativo+e+gostaria+de+atendimento.', '_blank');
                        return;
                      }
                      if (isPausedTile) {
                        showToast('Açaí e Milkshake pausados por alta demanda! Sorvetes, Picolés e Monte seu Pote estão liberados.');
                        return;
                      }
                      setCurrentScreen(item.id as typeof currentScreen);
                    }}
                    className={`${item.color} relative p-3 rounded-[20px] shadow-sm flex flex-col items-center justify-center gap-1 text-white transition-all ${isPausedTile ? 'opacity-55 grayscale-[30%]' : ''}`}
                  >
                    {isPausedTile && (
                      <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[9px] font-black uppercase tracking-wider shadow">
                        ⏸️ Pausado
                      </span>
                    )}
                    <div className="bg-white/20 p-2 rounded-xl">
                      {React.cloneElement(item.icon as React.ReactElement, { size: 20 })}
                    </div>
                    <span className="font-bold text-[11px] tracking-tight text-center">{item.label}</span>
                  </motion.button>
                  );
                })}
              </motion.div>
            )}

            <div className="w-full px-5 pb-10 mt-10 space-y-3">
               {/* Endereço / Google Maps */}
               <a 
                 href="https://www.google.com/maps/search/?api=1&query=Amarena+Sorvetes+Passos+Rua+Dois+de+Novembro"
                 target="_blank"
                 rel="noopener noreferrer"
                 className="bg-white p-5 rounded-3xl shadow-sm border border-stone-100 flex items-center justify-between hover:shadow-md hover:border-amarena-red/30 transition-all active:scale-[0.98] cursor-pointer block"
               >
                 <div className="flex items-center gap-4">
                   <div className="bg-red-100 p-3 rounded-2xl text-amarena-red flex-shrink-0"><MapPin size={20} /></div>
                   <div>
                     <p className="font-bold text-stone-800 text-sm">Rua Dois de Novembro</p>
                     <p className="text-xs text-stone-400">Centro - Passos, MG • Ver rota no Maps</p>
                   </div>
                 </div>
                 <ChevronRight size={18} className="text-stone-300" />
               </a>

               {/* WhatsApp */}
               <a 
                 href="https://wa.me/5535998471089?text=Ol%C3%A1%21+Vim+pelo+aplicativo+e+gostaria+de+atendimento."
                 target="_blank"
                 rel="noopener noreferrer"
                 className="bg-white p-5 rounded-3xl shadow-sm border border-stone-100 flex items-center justify-between hover:shadow-md hover:border-amarena-green/30 transition-all active:scale-[0.98] cursor-pointer block"
               >
                 <div className="flex items-center gap-4">
                   <div className="bg-green-100 p-3 rounded-2xl text-amarena-green flex-shrink-0"><MessageCircle size={20} /></div>
                   <div>
                     <p className="font-bold text-stone-800 text-sm">Fale conosco no WhatsApp</p>
                     <p className="text-xs text-stone-400">(35) 99847-1089 • Atendimento online</p>
                   </div>
                 </div>
                 <ChevronRight size={18} className="text-stone-300" />
               </a>

               {/* Instagram */}
               <a 
                 href="https://www.instagram.com/amarenapassos/"
                 target="_blank"
                 rel="noopener noreferrer"
                 className="bg-white p-5 rounded-3xl shadow-sm border border-stone-100 flex items-center justify-between hover:shadow-md hover:border-pink-300 transition-all active:scale-[0.98] cursor-pointer block"
               >
                 <div className="flex items-center gap-4">
                   <div className="bg-pink-100 p-3 rounded-2xl text-pink-500 flex-shrink-0"><Instagram size={20} /></div>
                   <div>
                     <p className="font-bold text-stone-800 text-sm">@amarenapassos</p>
                     <p className="text-xs text-stone-400">Siga no Instagram • Novidades e fotos</p>
                   </div>
                 </div>
                 <ChevronRight size={18} className="text-stone-300" />
               </a>
            </div>

            <AnimatePresence>
              {cart.length > 0 && (
                <motion.div 
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 100, opacity: 0 }}
                  className="sticky bottom-6 left-0 right-0 px-5 z-40 pointer-events-none"
                >
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setCurrentScreen('checkout')}
                    className="w-full bg-amarena-red text-white py-4 rounded-2xl shadow-2xl flex items-center justify-between px-6 font-bold pointer-events-auto border-2 border-white/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-white text-amarena-red w-8 h-8 rounded-full flex items-center justify-center text-xs">
                        {cart.length}
                      </div>
                      <span className="text-sm">Ver Carrinho</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="font-black text-lg">R$ {cart.reduce((acc, item) => acc + (item.price * item.quantity), 0).toFixed(2)}</span>
                       <ChevronRight size={20} />
                    </div>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Admin Access Link Hidden for Privacy - Access via URL /#admin */}
            <div className="flex flex-col items-center mt-12 gap-4">
              <div className="h-1 w-1 bg-stone-100 rounded-full opacity-0" />
            </div>

            <div className="relative mt-4 mb-10 overflow-hidden rounded-full">
              {adminHoldProgress > 0 && (
                <div 
                  className="absolute inset-0 bg-amarena-red/10 transition-all duration-75"
                  style={{ width: `${adminHoldProgress}%` }}
                />
              )}
              <button 
                onMouseDown={startAdminHold}
                onMouseUp={cancelAdminHold}
                onMouseLeave={cancelAdminHold}
                onTouchStart={startAdminHold}
                onTouchEnd={cancelAdminHold}
                className="relative px-4 py-2 text-stone-200 text-[10px] font-medium uppercase tracking-[0.2em] transition-colors active:text-amarena-red/40 select-none"
              >
                © 2025 Amarena Sorvetes • Passos/MG
              </button>
            </div>
          </div>
        );

      case 'sorvete':
      case 'picole':
      case 'promos':
        return (
          <div className="px-6 py-10 animate-in fade-in slide-in-from-right-4 no-print">
            <div className="flex justify-between items-center mb-10">
              <button 
                onClick={() => setCurrentScreen('home')} 
                className="p-4 bg-white/50 backdrop-blur-md rounded-2xl text-stone-800 shadow-sm transition-all active:scale-95 border border-stone-100"
              >
                <ChevronLeft size={24} />
              </button>
              <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">
                {menuItems.find(m => m.id === currentScreen)?.label}
              </h2>
              <div className="relative">
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setCurrentScreen('checkout')}
                  className="bg-amarena-red p-4 rounded-2xl text-white shadow-lg shadow-amarena-red/20 active:scale-95 transition-all outline-none"
                >
                  <ShoppingCart size={24} />
                  <AnimatePresence>
                    {cart.length > 0 && (
                      <motion.span 
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        key={cart.length}
                        transition={{ type: "spring", stiffness: 500, damping: 15 }}
                        className="absolute -top-2 -right-2 bg-amarena-green text-white text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-white shadow-sm"
                      >
                        {cart.length}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>

            {!isStoreOpen && (
              <div className="bg-amarena-red text-white p-4 rounded-2xl shadow-lg mb-8 flex items-center gap-4 animate-in slide-in-from-top-2 duration-300">
                <X size={20} className="flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm uppercase tracking-widest leading-none mb-1">Loja Fechada no momento</p>
                  <p className="text-[10px] opacity-90">Horário de Delivery: 12:00 às 21:00.</p>
                </div>
              </div>
            )}

              <div className="grid grid-cols-1 gap-5">
                {settings?.activePromotionTitle && currentScreen === 'promos' && (
                  <div 
                    role="button"
                    tabIndex={0}
                    className="w-full text-left bg-amarena-orange text-white overflow-hidden rounded-[32px] shadow-lg mb-4 cursor-pointer transition-transform hover:scale-[1.02] active:scale-95 outline-none"
                    onClick={() => {
                      if (settings.activePromotionImage) {
                        setShowPromoModal(true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        if (settings.activePromotionImage) {
                          setShowPromoModal(true);
                        }
                      }
                    }}
                  >
                    {settings.activePromotionImage ? (
                      <div className="w-full aspect-square relative bg-stone-200">
                         <img 
                            src={settings.activePromotionImage} 
                            alt={settings.activePromotionTitle}
                            className="w-full h-full object-cover"
                         />
                         <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
                         <div className="absolute bottom-0 left-0 p-6 w-full pointer-events-none">
                           <h3 className="font-bold text-2xl mb-1 text-white">{settings.activePromotionTitle}</h3>
                           <p className="text-sm text-stone-200">{settings.activePromotionBody}</p>
                         </div>
                      </div>
                    ) : (
                      <div className="p-6">
                        <h3 className="font-bold text-xl mb-1">{settings.activePromotionTitle}</h3>
                        <p className="text-sm opacity-90">{settings.activePromotionBody}</p>
                      </div>
                    )}
                  </div>
                )}

                {currentScreen === 'picole' && (
                  <div className="flex bg-stone-100/80 backdrop-blur-sm p-1 rounded-2xl mb-6 overflow-x-auto no-scrollbar border border-stone-200/50 shadow-inner">
                    {picoleSubcategories.map(sub => (
                      <button 
                        key={sub.id}
                        onClick={() => setCurrentPicoleSub(sub.id)}
                        className={`flex-1 min-w-[100px] py-3 rounded-xl font-bold text-[10px] tracking-widest transition-all whitespace-nowrap ${currentPicoleSub === sub.id ? 'bg-white text-amarena-red shadow-sm' : 'text-stone-500 hover:text-amarena-red'}`}
                      >
                        {sub.label.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
                  <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-1 gap-5"
                  >
                    {isFetchingProducts ? (
                      <>
                        <ProductSkeleton />
                        <ProductSkeleton />
                        <ProductSkeleton />
                        <ProductSkeleton />
                        <ProductSkeleton />
                      </>
                    ) : products.filter(p => {
                      const matchesCategory = currentScreen === 'sorvete' 
                        ? (p.category === 'sorvete' || p.category === 'potes')
                        : (p.category === currentScreen);
                      
                      const matchesSubcategory = currentScreen === 'picole' 
                        ? (p.subcategory === currentPicoleSub || (!p.subcategory && currentPicoleSub === 'frutas'))
                        : true;

                      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                          p.description?.toLowerCase().includes(searchQuery.toLowerCase());
                      return matchesCategory && matchesSubcategory && (p.active ?? true) && matchesSearch;
                    }).map(product => (
                      <motion.div 
                        variants={itemVariants}
                        whileHover={{ y: -4, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
                        key={product.id} 
                        className="bg-white p-5 rounded-[32px] shadow-sm border border-stone-100 flex items-center justify-between gap-4 group transition-shadow hover:shadow-xl"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-20 h-20 bg-stone-50 rounded-[24px] overflow-hidden flex-shrink-0 border border-stone-50">
                            {product.image ? (
                              <img 
                                src={product.image} 
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 cursor-pointer" 
                                alt={product.name} 
                                referrerPolicy="no-referrer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedImage({ src: product.image!, alt: product.name });
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-200">
                                <IceCream size={32} />
                              </div>
                            )}
                          </div>
                          <div>
                            <h3 className="font-bold text-stone-800 text-lg leading-tight mb-1">{product.name}</h3>
                            <p className="text-amarena-red font-black text-xl">R$ {product.price.toFixed(2)}</p>
                          </div>
                        </div>
                        <motion.button 
                          whileTap={{ scale: 0.9 }}
                          whileHover={{ scale: 1.1 }}
                          className="w-14 h-14 flex items-center justify-center bg-amarena-red text-white !p-0 rounded-2xl shadow-xl shadow-amarena-red/20 outline-none"
                          onClick={() => {
                            addToCart({ name: product.name, price: product.price, quantity: 1 });
                          }}
                        >
                          <ShoppingCart size={24} />
                        </motion.button>
                      </motion.div>
                    ))}
                  </motion.div>
            </div>
          </div>
        );

      case 'milkshake': {
        const disabledMilkshakeSizes = settings?.milkshakeDisabledSizes || [];
        const currentSizes = milkshakeSizes.filter(s => !disabledMilkshakeSizes.includes(s.id));
        const currentOptions = milkshakeOptions.map(o => ({ name: o.name, price: o.price }));

        return (
          <div className="animate-in fade-in duration-500 no-print flex flex-col min-h-screen bg-white">
            <div className="bg-amarena-purple p-6 text-white flex flex-col gap-4 sticky top-0 z-50">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => { setCurrentScreen('home'); setSelectedMilkshakeSize(null); setMilkshakeFlavorInput(''); setMilkshakeAddons([]); }}
                  className="hover:bg-white/20 p-2 rounded-xl"
                >
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-xl font-bold tracking-tight text-center flex-1 pr-10">
                  {milkshakeCategory === 'milkshake' ? 'Milkshake' : 'Sundae'}
                </h2>
              </div>
              
              {!isStoreOpen && (
                <div className="bg-white/10 text-white p-3 rounded-xl border border-white/20 flex items-center gap-3">
                  <X size={16} />
                  <p className="text-[10px] font-bold uppercase tracking-widest">Loja Fechada • Delivery das 12h às 21h</p>
                </div>
              )}

              {/* Category Toggle */}
              <div className="flex bg-white/20 p-1 rounded-2xl">
                 <button 
                  onClick={() => { setMilkshakeCategory('milkshake'); setSelectedMilkshakeSize(null); setMilkshakeAddons([]); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all bg-white text-amarena-purple shadow-sm`}
                 >
                   Milkshake
                 </button>
              </div>
            </div>

            <div className="flex-1 p-6 space-y-8 pb-20">
              {/* Size Selection */}
              <div>
                <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest mb-4 pl-1">Escolha o Tamanho</h3>
                <div className="grid grid-cols-2 gap-4">
                  {currentSizes.map(size => (
                    <button
                      key={size.id}
                      onClick={() => setSelectedMilkshakeSize(size.id)}
                      className={`bg-white border-2 p-6 rounded-3xl text-center shadow-sm transition-all flex flex-col items-center gap-2 ${
                        selectedMilkshakeSize === size.id ? 'border-amarena-purple shadow-md' : 'border-stone-100'
                      }`}
                    >
                      <div className={`p-4 rounded-2xl ${selectedMilkshakeSize === size.id ? 'bg-amarena-purple text-white' : 'bg-stone-50 text-amarena-purple'}`}>
                        {milkshakeCategory === 'milkshake' ? <CupSoda size={32} /> : <Soup size={32} />}
                      </div>
                      <p className="font-bold text-xl text-stone-700">{size.label}</p>
                      <p className={`font-black text-lg ${selectedMilkshakeSize === size.id ? 'text-amarena-purple' : 'text-amarena-purple/60'}`}>
                        R$ {size.price.toFixed(2)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Flavor Selection Box */}
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-bold text-stone-500 uppercase tracking-widest pl-1">Escolha o Sabor do Sorvete</label>
                  <p className="text-xs text-stone-400 font-medium pl-1 mt-0.5">Selecione 1 sabor para o seu milkshake</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { name: 'Morango', emoji: '🍓' },
                    { name: 'Chocolate', emoji: '🍫' },
                    { name: 'Ninho Trufado', emoji: '🥛' },
                    { name: 'Sorvete de Nutella', emoji: '🌰' }
                  ].map((flavor) => {
                    const normKey = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                    const unavailList = (settings?.saiposUnavailableFlavors || []).map(normKey);
                    const fKey = normKey(flavor.name).replace(/^sorvete de\s+/, '');
                    const isOutOfStock = unavailList.includes(fKey) || (fKey === 'chocolate' && unavailList.includes('chocolate meio amargo'));
                    const isSelected = !isOutOfStock && milkshakeFlavorInput === flavor.name;
                    return (
                      <button
                        key={flavor.name}
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => { if (!isOutOfStock) setMilkshakeFlavorInput(flavor.name); }}
                        className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-2 text-left transition-all ${
                          isOutOfStock
                            ? 'border-red-100 bg-red-50/40 opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'border-amarena-purple bg-amarena-purple/5 shadow-md cursor-pointer'
                            : 'border-stone-100 bg-white hover:border-amarena-purple/30 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl flex-shrink-0">{flavor.emoji}</span>
                          <div className="flex flex-col min-w-0">
                            <span className={`font-bold text-sm leading-tight ${isOutOfStock ? 'text-stone-400 line-through' : isSelected ? 'text-amarena-purple' : 'text-stone-700'}`}>
                              {flavor.name}
                            </span>
                            {isOutOfStock && (
                              <span className="text-[10px] font-black uppercase text-red-500 mt-0.5">Em falta</span>
                            )}
                          </div>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                          isOutOfStock ? 'border-red-200 bg-red-100' : isSelected ? 'border-amarena-purple bg-amarena-purple' : 'border-stone-200'
                        }`}>
                          {isSelected && <Check size={12} className="text-white" strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <section className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-stone-800">Adicionais (opcional)</h3>
                  <p className="text-xs text-stone-400 font-medium">Valores cobrados a parte</p>
                </div>
                
                <div className="space-y-3">
                  {currentOptions.map(opt => {
                    const isSelected = milkshakeAddons.includes(opt.name);
                    return (
                      <button
                        key={opt.name}
                        onClick={() => setMilkshakeAddons(prev => isSelected ? prev.filter(i => i !== opt.name) : [...prev, opt.name])}
                        className={`w-full p-5 rounded-2xl border-2 flex justify-between items-center transition-all bg-white ${
                          isSelected ? 'border-amarena-purple shadow-sm' : 'border-stone-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                           <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'border-amarena-purple bg-amarena-purple' : 'border-stone-200'}`}>
                              {isSelected && <Check size={14} className="text-white" />}
                           </div>
                           <span className="font-bold text-stone-700">{opt.name}</span>
                        </div>
                        {opt.price > 0 && <span className="font-black text-amarena-purple">+ R$ {opt.price.toFixed(2)}</span>}
                        {opt.price === 0 && <span className="text-[10px] font-bold text-amarena-green uppercase tracking-widest">Grátis</span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="p-6 bg-white border-t border-stone-100 z-50">
              {(() => {
                const sizePrice = currentSizes.find(s => s.id === selectedMilkshakeSize)?.price || 0;
                const addonsPrice = milkshakeAddons.reduce((acc, name) => acc + (currentOptions.find(o => o.name === name)?.price || 0), 0);
                const total = sizePrice > 0 ? sizePrice + addonsPrice : 0;
                const canFinish = selectedMilkshakeSize && milkshakeFlavorInput.trim().length > 0;

                return (
                  <>
                    <div className="flex justify-between items-center mb-4">
                       <p className="text-xl font-bold text-amarena-purple">Total:</p>
                       <p className="text-3xl font-display font-black text-amarena-purple">R$ {total.toFixed(2)}</p>
                    </div>

                    <Button 
                      variant={canFinish ? "purple" : "outline"}
                      disabled={!canFinish}
                      className={`w-full py-5 text-lg uppercase font-black tracking-widest ${!canFinish ? 'opacity-30' : 'shadow-xl shadow-amarena-purple/20'}`}
                      onClick={() => {
                        const sizeObj = currentSizes.find(s => s.id === selectedMilkshakeSize);
                        setCart(prev => [...prev, {
                          name: `${milkshakeCategory === 'milkshake' ? 'Milkshake' : 'Sundae'} ${sizeObj?.label} - ${milkshakeFlavorInput} ${milkshakeAddons.length > 0 ? `(+ ${milkshakeAddons.join(', ')})` : ''}`,
                          price: total,
                          quantity: 1
                        }]);
                        setCurrentScreen('home');
                        setSelectedMilkshakeSize(null);
                        setMilkshakeFlavorInput('');
                        setMilkshakeAddons([]);
                      }}
                    >
                      <ShoppingCart size={20} className="mr-2" />
                      Adicionar ao Carrinho
                    </Button>
                  </>
                );
              })()}
            </div>
          </div>
        );
      }

      case 'potePersonalizado': {
        return (
          <div className="animate-in fade-in duration-500 no-print flex flex-col min-h-screen bg-white">
            <div className="bg-amarena-orange p-6 text-white flex items-center gap-4 sticky top-0 z-50">
              <button 
                onClick={() => { setCurrentScreen('home'); setSelectedTubSize(null); setTubFlavors(['', '', '']); }}
                className="hover:bg-white/20 p-2 rounded-xl"
              >
                <ChevronLeft size={24} />
              </button>
              <h2 className="text-xl font-bold tracking-tight">Monte seu Pote</h2>
            </div>
            
            <div className="flex-1 p-6 space-y-8 pb-20">
              {/* Size Selection */}
              <div>
                <h3 className="text-sm font-bold text-stone-500 uppercase tracking-widest mb-4 pl-1">Escolha o Tamanho</h3>
                <div className="grid grid-cols-3 gap-2">
                  {tubSizes.map(size => (
                    <button
                      key={size.id}
                      onClick={() => setSelectedTubSize(size.id)}
                      className={`bg-white border-2 p-4 rounded-3xl text-center shadow-sm transition-all flex flex-col items-center gap-2 ${
                        selectedTubSize === size.id ? 'border-amarena-orange shadow-md' : 'border-stone-100'
                      }`}
                    >
                      <p className="font-bold text-sm text-stone-700">{size.label}</p>
                      <p className={`font-black text-sm ${selectedTubSize === size.id ? 'text-amarena-orange' : 'text-amarena-orange/60'}`}>
                        R$ {size.price.toFixed(2)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Flavor Inputs */}
              <div className="space-y-4">
                <label className="text-sm font-bold text-stone-500 uppercase tracking-widest pl-1">Escolha até 3 sabores</label>
                {tubFlavors.map((flavor, idx) => (
                  <input 
                    key={idx}
                    type="text"
                    placeholder={`Sabor ${idx + 1}`}
                    value={flavor}
                    onChange={(e) => {
                      const newFlavors = [...tubFlavors];
                      newFlavors[idx] = e.target.value;
                      setTubFlavors(newFlavors);
                    }}
                    className="w-full p-5 rounded-2xl bg-stone-50 border border-stone-100 focus:border-amarena-orange outline-none font-bold text-stone-800 transition-all"
                  />
                ))}
              </div>
            </div>

            {/* Total / Add to Cart */}
            <div className="p-6 bg-white border-t border-stone-100 z-50">
              {(() => {
                const total = tubSizes.find(s => s.id === selectedTubSize)?.price || 0;
                const flavoredCount = tubFlavors.filter(f => f.trim().length > 0).length;
                const canFinish = selectedTubSize && flavoredCount > 0;

                return (
                  <>
                    <div className="flex justify-between items-center mb-4">
                       <p className="text-xl font-bold text-amarena-orange">Total:</p>
                       <p className="text-3xl font-display font-black text-amarena-orange">R$ {total.toFixed(2)}</p>
                    </div>

                    <Button 
                      variant={canFinish ? "orange" : "outline"}
                      disabled={!canFinish}
                      className={`w-full py-5 text-lg uppercase font-black tracking-widest ${!canFinish ? 'opacity-30' : 'shadow-xl shadow-amarena-orange/20'}`}
                      onClick={() => {
                        const sizeObj = tubSizes.find(s => s.id === selectedTubSize);
                        addToCart({
                          name: `Pote Personalizado ${sizeObj?.label} (${tubFlavors.filter(f => f.trim().length > 0).join(', ')})`,
                          price: total,
                          quantity: 1
                        });
                        setCurrentScreen('home');
                        setSelectedTubSize(null);
                        setTubFlavors(['', '', '']);
                      }}
                    >
                      <ShoppingCart size={20} className="mr-2" />
                      Adicionar ao Carrinho
                    </Button>
                  </>
                );
              })()}
            </div>
          </div>
        );
      }

      case 'acai':
        return (
          <div className="animate-in fade-in duration-500 no-print flex flex-col min-h-screen bg-white">
            <div className="bg-amarena-purple p-6 text-white flex items-center gap-4 sticky top-0 z-50">
              <button 
                onClick={() => { setCurrentScreen('home'); setSelectedSize(null); }}
                className="hover:bg-white/20 p-2 rounded-xl"
              >
                <ChevronLeft size={24} />
              </button>
              <h2 className="text-xl font-bold tracking-tight">Açaí</h2>
            </div>
            
            {!isStoreOpen && (
              <div className="mx-6 mt-6 bg-amarena-red/5 p-4 rounded-2xl border border-amarena-red/10 flex items-center gap-4">
                <div className="bg-amarena-red text-white p-2 rounded-xl">
                  <X size={16} />
                </div>
                <div>
                  <p className="text-amarena-red font-bold text-xs uppercase tracking-widest leading-none mb-1">Loja Fechada no momento</p>
                  <p className="text-[9px] text-stone-500 font-medium">Nosso horário de Delivery é das 12h às 21h.</p>
                </div>
              </div>
            )}

            {!selectedSize ? (
              <div className="px-6 py-8 space-y-6 flex-1">
                <h3 className="text-lg font-bold text-stone-800">Escolha o Tamanho</h3>
                <div className="grid grid-cols-2 gap-4">
                  {acaiSizes
                    .filter(size => !(settings?.acaiDisabledSizes || []).includes(size.id))
                    .map(size => (
                    <button
                      key={size.id}
                      onClick={() => setSelectedSize(size.id)}
                      className="bg-cream border-2 border-stone-50 p-6 rounded-[32px] text-center shadow-sm hover:border-amarena-purple transition-all active:scale-95 flex flex-col items-center gap-2"
                    >
                      <div className="text-amarena-purple mb-1">
                        {React.cloneElement(size.icon as React.ReactElement, { size: 32 })}
                      </div>
                      <p className="font-bold text-xl text-stone-700">{size.label}</p>
                      <p className="text-amarena-purple font-black text-lg">R$ {size.price.toFixed(2)}</p>
                      <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wide">{size.rules}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col">
                 <div className="bg-amarena-purple/5 p-4 flex justify-between items-center border-b border-amarena-purple/10">
                    <div className="flex items-center gap-3">
                      <div className="bg-amarena-purple text-white p-2 rounded-xl">
                        {React.cloneElement(acaiSizes.find(s => s.id === selectedSize)?.icon as React.ReactElement, { size: 20 })}
                      </div>
                      <div>
                        <h4 className="font-bold text-amarena-purple">Açaí {acaiSizes.find(s => s.id === selectedSize)?.label}</h4>
                        <p className="text-[10px] text-amarena-purple/60 font-bold uppercase tracking-widest">
                           {acaiSizes.find(s => s.id === selectedSize)?.rules}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => { setSelectedSize(null); setSelections([]); }} className="text-amarena-purple text-xs font-bold uppercase hover:underline">Trocar</button>
                 </div>

                 <div className="flex-1 p-4 space-y-8 pb-20">
                    {(() => {
                      const acaiIceCreams = [
                        { name: 'Sorvete de Creme', emoji: '🍦' },
                        { name: 'Sorvete de Ninho Trufado', emoji: '🥛' },
                        { name: 'Sorvete de Nutella', emoji: '🌰' }
                      ];
                      const iceCreamNamesLower = acaiIceCreams.map(ic => ic.name.toLowerCase());
                      const isIceCreamOpt = (val: string) => iceCreamNamesLower.includes(val.toLowerCase());

                      const maxVerdes = 3;
                      const maxLaranjas = (selectedSize === 'M500' || selectedSize === 'G800') ? 2 : 1;
                      
                      const countLaranjas = selections.filter(s => acaiOptions.laranjas.includes(s)).length;
                      const countVerdes = selections.filter(s => acaiOptions.verdes.includes(s)).length;
                      const selectedIceCream = selections.find(s => isIceCreamOpt(s)) || null;
                      const regularVerdes = acaiOptions.verdes.filter(opt => !isIceCreamOpt(opt));

                      return (
                        <div className="space-y-6">
                          {/* Box Destacado de Sorvetes para o Açaí */}
                          <div className="bg-purple-50/70 border-2 border-amarena-purple/20 rounded-3xl p-4 space-y-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-xs font-black text-amarena-purple uppercase tracking-wide">
                                  🍨 Vai querer sorvete no seu açaí? Temos 3 sabores
                                </h4>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                                  GRÁTIS NO SEU AÇAÍ
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-500 font-medium mt-1">
                                GRÁTIS NO SEU AÇAÍ — escolha 1 sabor abaixo (não desconta dos seus acompanhamentos)
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              {acaiIceCreams.map(ic => {
                                const normKey = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
                                const unavailList = (settings?.saiposUnavailableFlavors || []).map(normKey);
                                const icKey = normKey(ic.name).replace(/^sorvete de\s+/, '');
                                const isOutOfStock = unavailList.includes(icKey);
                                const isSelected = !isOutOfStock && selectedIceCream?.toLowerCase() === ic.name.toLowerCase();
                                return (
                                  <button
                                    key={ic.name}
                                    type="button"
                                    disabled={isOutOfStock}
                                    onClick={() => {
                                      if (isOutOfStock) return;
                                      if (isSelected) {
                                        setSelections(prev => prev.filter(item => !isIceCreamOpt(item)));
                                      } else {
                                        setSelections(prev => [...prev.filter(item => !isIceCreamOpt(item)), ic.name]);
                                      }
                                    }}
                                    className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-2 text-left transition-all ${
                                      isOutOfStock
                                        ? 'border-red-100 bg-red-50/40 opacity-60 cursor-not-allowed'
                                        : isSelected
                                        ? 'border-amarena-purple bg-amarena-purple/5 shadow-md cursor-pointer'
                                        : 'border-stone-100 bg-white hover:border-amarena-purple/30 cursor-pointer'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-lg flex-shrink-0">{ic.emoji}</span>
                                      <div className="flex flex-col min-w-0">
                                        <span className={`font-bold text-xs leading-tight ${isOutOfStock ? 'text-stone-400 line-through' : isSelected ? 'text-amarena-purple' : 'text-stone-700'}`}>
                                          {ic.name}
                                        </span>
                                        {isOutOfStock && (
                                          <span className="text-[10px] font-black uppercase text-red-500 mt-0.5">Em falta</span>
                                        )}
                                      </div>
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                      isSelected ? 'border-amarena-purple bg-amarena-purple' : 'border-stone-200'
                                    }`}>
                                      {isSelected && <Check size={12} className="text-white" strokeWidth={3} />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                             {/* Laranjas */}
                             <div>
                                <div className="bg-amarena-orange text-white p-3 rounded-t-2xl text-center text-[10px] font-black tracking-widest uppercase">
                                   Laranjas ({countLaranjas}/{maxLaranjas})
                                </div>
                                <div className="bg-amarena-orange/5 p-2 rounded-b-2xl space-y-2 border-x border-b border-amarena-orange/20 max-h-[480px] overflow-y-auto">
                                   {acaiOptions.laranjas.map(opt => {
                                     const isSelected = selections.includes(opt);
                                     return (
                                       <button 
                                         key={opt}
                                         onClick={() => {
                                           if (!isSelected && countLaranjas >= maxLaranjas) return;
                                           setSelections(prev => isSelected ? prev.filter(i => i !== opt) : [...prev, opt]);
                                         }}
                                         className={`w-full p-3 rounded-xl text-[10px] font-bold text-left transition-all ${
                                           isSelected ? 'bg-amarena-orange text-white shadow-md' : 'bg-white text-amarena-orange border border-amarena-orange/30'
                                         } ${!isSelected && countLaranjas >= maxLaranjas ? 'opacity-30' : ''}`}
                                       >
                                         {opt}
                                       </button>
                                     );
                                   })}
                                </div>
                             </div>

                             {/* Verdes */}
                             <div>
                                <div className="bg-amarena-green text-white p-3 rounded-t-2xl text-center text-[10px] font-black tracking-widest uppercase">
                                   Verdes ({countVerdes}/{maxVerdes})
                                </div>
                                <div className="bg-amarena-green/5 p-2 rounded-b-2xl space-y-2 border-x border-b border-amarena-green/20 max-h-[480px] overflow-y-auto">
                                   {regularVerdes.map(opt => {
                                     const isSelected = selections.includes(opt);
                                     return (
                                       <button 
                                         key={opt}
                                         onClick={() => {
                                           if (!isSelected && countVerdes >= maxVerdes) return;
                                           setSelections(prev => isSelected ? prev.filter(i => i !== opt) : [...prev, opt]);
                                         }}
                                         className={`w-full p-3 rounded-xl text-[10px] font-bold text-left transition-all ${
                                           isSelected ? 'bg-amarena-green text-white shadow-md' : 'bg-white text-amarena-green border border-amarena-green/30'
                                         } ${!isSelected && countVerdes >= maxVerdes ? 'opacity-30' : ''}`}
                                       >
                                         {opt}
                                       </button>
                                     );
                                   })}
                                </div>
                             </div>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-4">
                       <h4 className="font-bold text-stone-800 border-l-4 border-amarena-purple pl-3 text-sm">Adicionais à Parte (Pagos)</h4>
                       <div className="grid grid-cols-2 gap-3">
                          {paidAddons.map(addon => {
                            const isSelected = selections.includes(addon.name);
                            return (
                              <button 
                                 key={addon.name}
                                 onClick={() => setSelections(prev => isSelected ? prev.filter(i => i !== addon.name) : [...prev, addon.name])}
                                 className={`p-4 rounded-2xl border transition-all text-left ${
                                   isSelected ? 'bg-amarena-orange text-white border-amarena-orange shadow-md' : 'bg-orange-50/50 border-amarena-orange/20 text-amarena-dark'
                                 }`}
                              >
                                 <p className={`font-bold text-xs ${isSelected ? 'text-white' : 'text-stone-800'}`}>{addon.name}</p>
                                 <p className={`font-black text-sm ${isSelected ? 'text-white/80' : 'text-amarena-orange'}`}>+R$ {addon.price.toFixed(2)}</p>
                              </button>
                            );
                          })}
                       </div>
                    </div>
                 </div>

                 {/* Selections Tracking */}
                 {(() => {
                   const sizeObj = acaiSizes.find(s => s.id === selectedSize);
                   const maxVerdes = 3;
                   const maxLaranjas = (selectedSize === 'M500' || selectedSize === 'G800') ? 2 : 1;
                   
                   const countLaranjas = selections.filter(s => acaiOptions.laranjas.includes(s)).length;
                   const acaiIceCreamLower = ['sorvete de creme', 'sorvete de ninho trufado', 'sorvete de nutella'];
                   const countVerdes = selections.filter(s => acaiOptions.verdes.includes(s)).length;
                   const chosenIceCream = selections.find(s => acaiIceCreamLower.includes(s.toLowerCase())) || null;
                   
                   const selectedPaidAddons = selections.filter(s => paidAddons.find(a => a.name === s));
                   const paidTotal = selectedPaidAddons.reduce((acc, name) => acc + (paidAddons.find(a => a.name === name)?.price || 0), 0);
                   const finalPrice = (sizeObj?.price || 0) + paidTotal;

                   const faltamVerdes = Math.max(0, maxVerdes - countVerdes);
                   const faltamLaranjas = Math.max(0, maxLaranjas - countLaranjas);
                   const canFinish = faltamVerdes === 0 && faltamLaranjas === 0;

                   return (
                     <div className="p-6 bg-white border-t border-stone-100 z-50">
                        <div className="flex justify-between items-center mb-4">
                           <p className="font-bold text-stone-400 uppercase tracking-widest text-xs">Total:</p>
                           <p className="text-3xl font-display font-black text-amarena-purple">R$ {finalPrice.toFixed(2)}</p>
                        </div>
                        
                        {!canFinish ? (
                          <div className="bg-orange-50 p-3 rounded-2xl text-center mb-4 border border-amarena-orange/10">
                             <p className="text-[10px] font-bold text-amarena-orange uppercase tracking-widest">
                                {faltamVerdes > 0 && `Faltam ${faltamVerdes} opções VERDES `}
                                {faltamLaranjas > 0 && `${faltamVerdes > 0 ? '• ' : ''}Faltam ${faltamLaranjas} opções LARANJAS`}
                             </p>
                          </div>
                        ) : (
                          <div className="bg-green-50 p-3 rounded-2xl text-center mb-4 border border-amarena-green/10">
                             <p className="text-[10px] font-bold text-amarena-green uppercase tracking-widest">
                                Seleção Completa!
                             </p>
                          </div>
                        )}

                        <Button 
                          variant={canFinish ? "purple" : "outline"}
                          disabled={!canFinish}
                          className={`w-full py-5 text-lg uppercase font-black tracking-widest ${!canFinish ? 'opacity-50 cursor-not-allowed' : 'shadow-xl shadow-amarena-purple/20'}`}
                          onClick={() => {
                            if (sizeObj) {
                              const otherSelections = selections.filter(s => !acaiIceCreamLower.includes(s.toLowerCase()));
                              const ticketSelections = chosenIceCream
                                ? [`COM ${chosenIceCream.toUpperCase()}`, ...otherSelections]
                                : otherSelections;
                              addToCart({
                                name: `Açaí ${sizeObj.label} (${ticketSelections.join(', ')})`,
                                price: finalPrice,
                                quantity: 1
                              });
                              setCurrentScreen('home'); // Go back to home after adding
                            }
                          }}
                        >
                          Adicionar ao Carrinho
                        </Button>
                     </div>
                   );
                 })()}
              </div>
            )}
          </div>
        );

      case 'admin':
        if (!isAdminLoggedIn) {
          return (
            <div className="px-6 py-20 min-h-screen flex flex-col items-center justify-center animate-in fade-in zoom-in-95 no-print relative overflow-hidden">
              {/* Login Background Accents */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-32 -mt-32" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl -ml-32 -mb-32" />

              <div className="w-full max-w-md bg-white p-8 md:p-12 rounded-[48px] shadow-premium border border-amarena/5 relative z-10">
                <div className="flex flex-col items-center mb-8">
                  <Logo />
                  <div className="mt-8 bg-primary/5 px-4 py-2 rounded-full">
                    <p className="text-primary font-bold text-xs uppercase tracking-widest flex items-center gap-2">
                       <Settings size={14} className="animate-spin-slow" /> Painel Interno
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAdminLogin} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-amarena/40 uppercase tracking-widest ml-1">Acesso do Operador</label>
                    <input 
                      type="text" 
                      value={adminUser}
                      onChange={e => setAdminUser(e.target.value)}
                      className="w-full p-5 bg-stone-50 border-none rounded-3xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium text-amarena" 
                      placeholder="Usuário"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-amarena/40 uppercase tracking-widest ml-1">Chave de Segurança</label>
                    <input 
                      type="password" 
                      value={adminPass}
                      onChange={e => setAdminPass(e.target.value)}
                      className="w-full p-5 bg-stone-50 border-none rounded-3xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium text-amarena" 
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <Button loading={loading} className="w-full py-5 rounded-3xl text-lg shadow-xl shadow-amarena-red/20 mt-6">
                    Autenticar Operação
                  </Button>
                </form>
                
                <button 
                  onClick={() => setCurrentScreen('home')}
                  className="w-full text-center mt-8 text-amarena/30 text-xs font-bold uppercase tracking-widest hover:text-amarena-red transition-colors"
                >
                  Voltar ao Terminal Inicial
                </button>
              </div>
            </div>
          );
        }

        const isStandaloneWhatsApp =
          window.location.hash === '#whatsapp' || window.location.pathname === '/whatsapp';

        if (isStandaloneWhatsApp) {
          return (
            <div className="h-screen w-screen bg-stone-50 p-2 sm:p-4 overflow-hidden">
              <AdminWhatsAppChat showToast={showToast} standalone />
            </div>
          );
        }

        return (
          <div className="h-screen flex flex-col md:flex-row bg-stone-50/50">
            {/* Sidebar for PC optimization */}
            <aside className="no-print w-full md:w-64 bg-white border-r border-stone-100 p-6 flex-shrink-0">
              <div className="flex items-center gap-3 mb-10">
                <div className="bg-amarena-red p-2 rounded-xl text-white">
                  <IceCream size={24} />
                </div>
                <h1 className="font-display font-bold text-xl text-stone-800">Amarena Admin</h1>
              </div>

              <nav className="space-y-2">
                <button 
                  onClick={() => setAdminSection('dashboard')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'dashboard' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <LayoutDashboard size={20} />
                  <span className="font-semibold">Início</span>
                </button>
                <button 
                  onClick={() => setAdminSection('orders')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'orders' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <History size={20} />
                  <span className="font-semibold">Pedidos</span>
                </button>
                <button 
                  onClick={() => setAdminSection('whatsapp')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer ${adminSection === 'whatsapp' ? 'bg-amarena-green text-white shadow-md shadow-amarena-green/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <MessageCircle size={20} />
                  <span className="font-semibold">WhatsApp</span>
                </button>
                <button 
                   onClick={() => setAdminSection('daily-closing')}
                   className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'daily-closing' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                   <Calculator size={20} />
                   <span className="font-semibold">Fechamento</span>
                </button>
                <button 
                  onClick={() => setAdminSection('delivery')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'delivery' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <Truck size={20} />
                  <span className="font-semibold">Entregas</span>
                </button>
                <button 
                  onClick={() => setAdminSection('products')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'products' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <Package size={20} />
                  <span className="font-semibold">Produtos</span>
                </button>
                <button 
                  onClick={() => setAdminSection('addons')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'addons' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <Settings size={20} />
                  <span className="font-semibold">Adicionais</span>
                </button>
                <button 
                  onClick={() => setAdminSection('settings')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${adminSection === 'settings' ? 'bg-amarena-red text-white shadow-md shadow-amarena-red/20' : 'text-stone-500 hover:bg-stone-50'}`}
                >
                  <Sliders size={20} />
                  <span className="font-semibold">Configurações</span>
                </button>
              </nav>

              <div className="mt-auto pt-10">
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-red-500 hover:bg-red-50 transition-all font-semibold"
                >
                  <LogOut size={20} />
                  Sair
                </button>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-6 md:p-10 print:p-0 print:bg-white">
              <div className="max-w-7xl mx-auto">
                {adminSection === 'whatsapp' && (
                  <AdminWhatsAppChat showToast={showToast} />
                )}
                {adminSection === 'dashboard' && (
                  <div className="animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                       <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">Painel de Controle</h2>
                       <button 
                         onClick={async () => {
                           const nextStatus = !(settings?.isStoreOpen ?? true);
                           const newSettings = { ...settings, isStoreOpen: nextStatus };
                           setSettings(newSettings);
                           try {
                             await axios.put('/api/settings', newSettings, {
                               headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                             });
                           } catch (err) {
                             console.error("Error updating store status:", err);
                             alert("Erro ao atualizar status da loja");
                           }
                         }}
                         className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-bold transition-all ${
                           (settings?.isStoreOpen ?? true) 
                             ? 'bg-amarena-green/10 text-amarena-green border-2 border-amarena-green/20 hover:bg-amarena-green/20' 
                             : 'bg-amarena-red/10 text-amarena-red border-2 border-amarena-red/20 hover:bg-amarena-red/20'
                         }`}
                       >
                         <div className={`w-3 h-3 rounded-full animate-pulse ${ (settings?.isStoreOpen ?? true) ? 'bg-amarena-green' : 'bg-amarena-red' }`} />
                         { (settings?.isStoreOpen ?? true) ? 'LOJA ABERTA' : 'LOJA FECHADA' }
                       </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <button 
                        onClick={() => setAdminSection('orders')}
                        className="bg-white p-8 rounded-[32px] shadow-sm border border-stone-100 flex flex-col items-center text-center hover:shadow-lg hover:border-amarena-red/10 transition-all group"
                      >
                        <p className="text-sm font-bold text-stone-400 uppercase tracking-widest mb-1 group-hover:text-amarena-red transition-colors">Pedidos Pendentes</p>
                        <p className="text-5xl font-display font-bold text-amarena-red">{orders.filter(o => o.status === 'pending').length}</p>
                      </button>
                      <button 
                        onClick={() => setAdminSection('products')}
                        className="bg-white p-8 rounded-[32px] shadow-sm border border-stone-100 flex flex-col items-center text-center hover:shadow-lg hover:border-amarena-green/10 transition-all group"
                      >
                        <p className="text-sm font-bold text-stone-400 uppercase tracking-widest mb-1 group-hover:text-amarena-green transition-colors">Total de Produtos</p>
                        <p className="text-5xl font-display font-bold text-amarena-green">{products.length}</p>
                      </button>
                      <div className="bg-white p-8 rounded-[32px] shadow-sm border border-stone-100 flex flex-col items-center text-center">
                        <p className="text-sm font-bold text-stone-400 uppercase tracking-widest mb-1">Total Hoje</p>
                        <p className="text-5xl font-display font-bold text-amarena-purple">R$ {orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled').reduce((acc, curr) => acc + curr.total, 0).toFixed(0)}</p>
                        {(() => {
                          const todayValid = orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled');
                          const waCount = todayValid.filter(o => o.source === 'whatsapp_ia').length;
                          const appCount = todayValid.length - waCount;
                          return (
                            <p className="text-[11px] font-bold text-stone-500 mt-2">
                              📱 App: {appCount} • 🤖 WhatsApp IA: {waCount}
                            </p>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Controle Rápido de Pico: Tempo de Espera & Pausar Cozinha */}
                    {(() => {
                      const currentDeliveryTime = settings?.deliveryTime || '30 a 50 min';
                      const isKitchenPaused = settings?.isKitchenPaused === true;

                      const saveQuickSettings = async (patch: Record<string, any>, toastMsg: string) => {
                        const newSettings = { ...settings, ...patch };
                        setSettings(newSettings);
                        try {
                          await axios.put('/api/settings', newSettings, {
                            headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                          });
                          showToast(toastMsg);
                        } catch (err) {
                          console.error('Erro ao salvar controle rápido:', err);
                          alert('Erro ao salvar alteração.');
                        }
                      };

                      const shiftMinutes = (delta: number) => {
                        const nums = currentDeliveryTime.match(/\d+/g)?.map(Number) || [30, 50];
                        const minM = Math.max(15, (nums[0] || 30) + delta);
                        const maxM = Math.max(minM + 10, (nums[1] || minM + 20) + delta);
                        const nextVal = `${minM} a ${maxM} min`;
                        saveQuickSettings({ deliveryTime: nextVal }, `Tempo atualizado: ${nextVal}`);
                      };

                      return (
                        <div className={`mt-6 bg-white p-6 md:p-8 rounded-[32px] shadow-sm border-2 transition-all ${isKitchenPaused ? 'border-amber-400 bg-amber-50/40' : 'border-stone-100'}`}>
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="text-xs font-black text-stone-400 uppercase tracking-widest">⏱️ Tempo de Espera Atual:</span>
                                <span className="px-3.5 py-1 rounded-full bg-amarena-purple/10 text-amarena-purple font-black text-sm">
                                  {currentDeliveryTime}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {[
                                  { label: '30 a 40 min', sub: 'Normal' },
                                  { label: '40 a 60 min', sub: 'Movimento' },
                                  { label: '60 a 80 min', sub: 'Pico' }
                                ].map((preset) => (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => saveQuickSettings({ deliveryTime: preset.label }, `Tempo atualizado: ${preset.label}`)}
                                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold border-2 transition-all cursor-pointer ${
                                      currentDeliveryTime === preset.label
                                        ? 'bg-amarena-purple text-white border-amarena-purple shadow-md'
                                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-amarena-purple/40'
                                    }`}
                                  >
                                    {preset.label} <span className="opacity-70 font-medium">({preset.sub})</span>
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => shiftMinutes(15)}
                                  className="px-4 py-2.5 rounded-2xl text-xs font-black bg-orange-50 text-orange-700 border-2 border-orange-200 hover:bg-orange-100 transition-all cursor-pointer"
                                >
                                  +15 min
                                </button>
                                <button
                                  type="button"
                                  onClick={() => shiftMinutes(-15)}
                                  className="px-4 py-2.5 rounded-2xl text-xs font-black bg-stone-50 text-stone-600 border-2 border-stone-200 hover:bg-stone-100 transition-all cursor-pointer"
                                >
                                  -15 min
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col items-stretch lg:items-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  saveQuickSettings(
                                    { isKitchenPaused: !isKitchenPaused },
                                    !isKitchenPaused
                                      ? 'Açaí e Milkshake pausados! Sorvetes, Picolés e Monte seu Pote continuam liberados.'
                                      : 'Cozinha retomada! Açaí e Milkshake liberados novamente.'
                                  )
                                }
                                className={`px-6 py-4 rounded-2xl font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-md ${
                                  isKitchenPaused
                                    ? 'bg-amarena-green text-white hover:brightness-105 animate-pulse'
                                    : 'bg-amber-500 text-white hover:bg-amber-600'
                                }`}
                              >
                                {isKitchenPaused ? '▶️ RETOMAR AÇAÍ E MILKSHAKE' : '⏸️ PAUSAR AÇAÍ E MILKSHAKE (COZINHA)'}
                              </button>
                              <span className="text-[11px] font-semibold text-stone-500 text-center lg:text-right">
                                {isKitchenPaused
                                  ? 'Açaí e Milkshake pausados no App e WhatsApp IA. Sorvetes, Picolés e Monte seu Pote seguem vendendo!'
                                  : 'Pausa só Açaí e Milkshake — mantém Sorvetes, Picolés e Monte seu Pote liberados!'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {adminSection === 'daily-closing' && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                    <div className="hidden print:block mb-10 text-center border-b pb-8">
                       <h1 className="font-brand text-4xl text-amarena-red mb-2 italic">Amarena Sorvetes</h1>
                       <h2 className="text-xl font-bold uppercase tracking-widest text-stone-800">Relatório de Fechamento de Caixa</h2>
                       <p className="text-stone-500 mt-2">Data: {new Date().toLocaleDateString('pt-BR')} | Hora: {new Date().toLocaleTimeString('pt-BR')}</p>
                    </div>

                    <div className="flex justify-between items-center mb-8 no-print">
                       <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">Fechamento de Caixa</h2>
                       <button 
                         onClick={() => {
                           setToast({ message: 'Preparando impressão...', visible: true });
                           setTimeout(() => {
                             window.print();
                             setToast({ message: '', visible: false });
                           }, 500);
                         }}
                         className="flex items-center gap-2 px-6 py-3 bg-stone-800 text-white rounded-2xl font-bold text-sm shadow-xl shadow-stone-200 active:scale-95 transition-all"
                       >
                         <Printer size={18} /> Imprimir Relatório
                       </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                       <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm">
                          <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Total em Vendas</p>
                          <p className="text-3xl font-brand text-amarena-purple">
                             R$ {orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled').reduce((acc, curr) => acc + curr.total, 0).toFixed(2)}
                          </p>
                       </div>
                       <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm">
                          <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Pedidos Concluídos</p>
                          <p className="text-3xl font-brand text-amarena-green">
                             {orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status === 'completed').length}
                          </p>
                       </div>
                       <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm">
                          <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Data de Referência</p>
                          <p className="text-xl font-bold text-stone-800">
                             {new Date().toLocaleDateString('pt-BR')}
                          </p>
                       </div>
                    </div>

                    <div className="bg-white rounded-[32px] border border-stone-100 shadow-sm overflow-hidden mb-8">
                       <div className="p-6 border-b border-stone-50 bg-stone-50/50">
                          <h3 className="font-bold text-stone-800 uppercase tracking-wider text-xs">Vendas por Canal (Hoje)</h3>
                       </div>
                       <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                          {(() => {
                             const todayValid = orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled');
                             const waOrders = todayValid.filter(o => o.source === 'whatsapp_ia');
                             const appOrders = todayValid.filter(o => o.source !== 'whatsapp_ia');
                             const waTotal = waOrders.reduce((acc, o) => acc + o.total, 0);
                             const appTotal = appOrders.reduce((acc, o) => acc + o.total, 0);
                             return (
                               <>
                                 <div className="flex justify-between items-center p-4 bg-purple-50/60 border border-amarena-purple/15 rounded-2xl">
                                    <div>
                                       <p className="font-black text-amarena-purple text-sm">📱 Direto no App</p>
                                       <p className="text-xs font-bold text-stone-500">{appOrders.length} {appOrders.length === 1 ? 'pedido' : 'pedidos'}</p>
                                    </div>
                                    <span className="font-black text-stone-800 text-lg">R$ {appTotal.toFixed(2)}</span>
                                 </div>
                                 <div className="flex justify-between items-center p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl">
                                    <div>
                                       <p className="font-black text-emerald-700 text-sm">🤖 Agente WhatsApp IA</p>
                                       <p className="text-xs font-bold text-stone-500">{waOrders.length} {waOrders.length === 1 ? 'pedido' : 'pedidos'}</p>
                                    </div>
                                    <span className="font-black text-stone-800 text-lg">R$ {waTotal.toFixed(2)}</span>
                                 </div>
                               </>
                             );
                          })()}
                       </div>
                    </div>

                    <div className="bg-white rounded-[32px] border border-stone-100 shadow-sm overflow-hidden mb-8">
                       <div className="p-6 border-b border-stone-50 bg-stone-50/50">
                          <h3 className="font-bold text-stone-800 uppercase tracking-wider text-xs">Conferência por Meio de Pagamento</h3>
                       </div>
                       <div className="p-6 space-y-4">
                          {(() => {
                             const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled');
                             const methods = {
                                'DELIVERY_PAYMENT': { label: 'Pagamento na Entrega', total: 0 },
                                'PIX': { label: 'PIX (Online/Manual)', total: 0 },
                                'CARD': { label: 'Cartão Online', total: 0 },
                                'OUTROS': { label: 'Outros', total: 0 }
                             };

                             todayOrders.forEach(o => {
                                const m = o.paymentMethod?.toUpperCase() || '';
                                if (m.includes('DELIVERY') || m.includes('ENTREGA') || m.includes('DINHEIRO') || m.includes('MAQUININHA')) methods.DELIVERY_PAYMENT.total += o.total;
                                else if (m.includes('PIX')) methods.PIX.total += o.total;
                                else if (m.includes('CARD')) methods.CARD.total += o.total;
                                else methods.OUTROS.total += o.total;
                             });

                             return Object.values(methods).map(m => (
                                <div key={m.label} className="flex justify-between items-center p-4 bg-stone-50 rounded-2xl">
                                   <span className="font-bold text-stone-600">{m.label}</span>
                                   <span className="font-black text-stone-800 text-lg">R$ {m.total.toFixed(2)}</span>
                                </div>
                             ));
                          })()}
                       </div>
                    </div>

                    <div className="bg-amarena-purple/5 border border-amarena-purple/10 p-8 rounded-[32px] no-print">
                       <h3 className="font-bold text-amarena-purple mb-4 flex items-center gap-2">
                          <Edit size={18} /> Validar Expediente
                       </h3>
                       <div className="space-y-4 max-w-md">
                          <div>
                             <label className="text-[10px] font-black text-amarena-purple/50 uppercase tracking-widest ml-1">Responsável pelo Caixa</label>
                             <input 
                               type="text" 
                               value={operatorName}
                               onChange={e => setOperatorName(e.target.value)}
                               className="w-full p-4 bg-white border-2 border-amarena-purple/10 rounded-2xl outline-none focus:border-amarena-purple/40 transition-all font-bold text-amarena-purple"
                               placeholder="Digite o nome do operador..."
                             />
                          </div>
                          <button 
                            disabled={!operatorName}
                            onClick={async () => {
                               try {
                                 const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString() && o.status !== 'cancelled');
                                 const methods = {
                                    'deliveryPayment': 0,
                                    'pix': 0,
                                    'card': 0,
                                    'others': 0
                                 };

                                 todayOrders.forEach(o => {
                                    const m = o.paymentMethod?.toUpperCase();
                                    if (m?.includes('DELIVERY')) methods.deliveryPayment += o.total;
                                    else if (m?.includes('PIX')) methods.pix += o.total;
                                    else if (m?.includes('CARD')) methods.card += o.total;
                                    else methods.others += o.total;
                                 });

                                 const closingData = {
                                   date: new Date().toISOString(),
                                   operator: operatorName,
                                   totalSales: todayOrders.reduce((acc, curr) => acc + curr.total, 0),
                                   completedOrdersCount: todayOrders.filter(o => o.status === 'completed').length,
                                   paymentMethods: methods
                                 };

                                 await axios.post('/api/daily-closings', closingData, {
                                   headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                 });

                                 setToast({ message: 'Conferência Registrada!', visible: true });
                                 setTimeout(() => setToast({ message: '', visible: false }), 3000);
                                 fetchClosings();
                                 setOperatorName('');
                               } catch (err) {
                                 console.error("Erro ao salvar fechamento:", err);
                                 alert("Erro ao registrar conferência.");
                               }
                            }}
                            className={`w-full py-4 rounded-2xl font-black uppercase tracking-[0.2em] transition-all ${operatorName ? 'bg-amarena-purple text-white shadow-xl shadow-amarena-purple/30' : 'bg-stone-200 text-stone-400 cursor-not-allowed'}`}
                          >
                             Finalizar Conferência do Dia
                          </button>
                       </div>
                    </div>

                    {/* History */}
                    {closings.length > 0 && (
                      <div className="mt-12 no-print">
                         <h3 className="text-xl font-bold text-stone-800 mb-6 uppercase tracking-tight">Últimos Fechamentos</h3>
                         <div className="space-y-4">
                            {closings.map((c: any) => (
                               <div key={c._id} className="bg-white p-6 rounded-[28px] border border-stone-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-all">
                                  <div className="flex items-center gap-4">
                                     <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center text-stone-400">
                                        <History size={20} />
                                     </div>
                                     <div>
                                        <p className="text-xs font-black text-stone-300 uppercase tracking-widest">{new Date(c.date).toLocaleDateString('pt-BR')}</p>
                                        <p className="font-bold text-stone-800">Conferido por: {c.operator}</p>
                                     </div>
                                  </div>
                                  <div className="flex items-center gap-8">
                                     <div className="text-right">
                                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Vendas</p>
                                        <p className="font-brand text-amarena-purple text-xl">R$ {c.totalSales.toFixed(2)}</p>
                                     </div>
                                     <div className="text-right">
                                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Pedidos</p>
                                        <p className="font-bold text-stone-800">{c.completedOrdersCount}</p>
                                     </div>
                                  </div>
                               </div>
                            ))}
                         </div>
                      </div>
                    )}
                  </div>
                )}

                {adminSection === 'delivery' && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                    <DeliveryConsole onBack={() => setAdminSection('dashboard')} />
                  </div>
                )}

                {adminSection === 'orders' && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                      <div>
                        <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">Gerenciar Pedidos</h2>
                        <p className="text-xs text-stone-500 mt-1">Arquive pedidos finalizados para limpar sua tela sem deletá-los.</p>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        {ordersTab === 'active' && orders.filter(o => !o.archived && o.status !== 'completed' && o.status !== 'cancelled').length > 0 && (
                          <button 
                            onClick={async () => {
                              const activeOrders = orders.filter(o => !o.archived && o.status !== 'completed' && o.status !== 'cancelled');
                              if (activeOrders.length === 0) return alert("Não há pedidos ativos para limpar.");
                              if (!confirm("Isso irá marcar TODOS os pedidos pendentes como 'Cancelados' para limpar sua tela de ativos. Deseja continuar?")) return;
                              
                              setLoading(true);
                              try {
                                for (const order of activeOrders) {
                                  await axios.patch(`/api/admin/orders/${order.id}`, { status: 'cancelled' }, {
                                    headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                  });
                                }
                                fetchOrders();
                                alert("Pedidos limpos com sucesso!");
                              } catch (err) {
                                alert("Erro ao limpar alguns pedidos.");
                              } finally {
                                setLoading(false);
                              }
                            }}
                            className="flex items-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all font-bold text-xs"
                          >
                            <Trash2 size={16} /> Cancelar Pedidos de Teste
                          </button>
                        )}

                        {ordersTab === 'completed' && orders.filter(o => !o.archived && (o.status === 'completed' || o.status === 'cancelled')).length > 0 && (
                          <button 
                            onClick={async () => {
                              if (!confirm("Deseja realmente arquivar todos os pedidos finalizados e cancelados para limpar a tela? Eles ainda poderão ser buscados na aba Histórico.")) return;
                              
                              setLoading(true);
                              try {
                                await axios.post('/api/admin/orders/archive-completed', {}, {
                                  headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                });
                                fetchOrders();
                                setToast({ message: "Pedidos arquivados com sucesso!", visible: true });
                                setTimeout(() => setToast({ message: '', visible: false }), 3000);
                              } catch (err) {
                                alert("Erro ao arquivar pedidos.");
                              } finally {
                                setLoading(false);
                              }
                            }}
                            className="flex items-center gap-2 px-4 py-2.5 bg-purple-50 text-amarena-purple rounded-xl hover:bg-purple-100 transition-all font-bold text-xs"
                          >
                            <Archive size={16} /> Arquivar Todos Concluídos
                          </button>
                        )}

                        <button onClick={fetchOrders} className="flex items-center gap-2 px-3 py-2.5 bg-stone-100 rounded-xl text-stone-600 hover:bg-stone-200 transition-colors text-xs font-bold" title="Atualizar Pedidos">
                          <RefreshCcw size={16} /> Atualizar
                        </button>
                      </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex bg-stone-100 p-1.5 rounded-[20px] mb-8 gap-1 w-full max-w-3xl">
                      <button
                        onClick={() => { setOrdersTab('active'); setOrdersSearchTerm(''); }}
                        className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${ordersTab === 'active' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                      >
                        Ativos ({orders.filter(o => !o.archived && o.status !== 'completed' && o.status !== 'cancelled').length})
                      </button>
                      <button
                        onClick={() => { setOrdersTab('completed'); setOrdersSearchTerm(''); }}
                        className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${ordersTab === 'completed' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                      >
                        Concluídos ({orders.filter(o => !o.archived && (o.status === 'completed' || o.status === 'cancelled')).length})
                      </button>
                      <button
                        onClick={() => { setOrdersTab('archived'); setOrdersSearchTerm(''); }}
                        className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${ordersTab === 'archived' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                      >
                        Histórico / Busca
                      </button>
                    </div>

                    {/* Search Field for Orders */}
                    <div className="mb-6 relative">
                      <input 
                        type="text" 
                        placeholder="Buscar por nome, telefone, nº do pedido, produto ou valor..."
                        className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-100 focus:border-amarena-purple/50 focus:bg-white outline-none text-stone-800 placeholder-stone-400 transition-all font-semibold text-sm shadow-sm"
                        value={ordersSearchTerm}
                        onChange={e => setOrdersSearchTerm(e.target.value)}
                      />
                      <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
                      {ordersSearchTerm && (
                        <button 
                          onClick={() => setOrdersSearchTerm('')} 
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-stone-400 hover:text-stone-600 px-2 py-1 bg-stone-200/50 rounded-md"
                        >
                          Limpar
                        </button>
                      )}
                    </div>

                    {/* Master Orders List */}
                    <div className="space-y-4">
                      {(() => {
                        const activeList = orders.filter(o => !o.archived && o.status !== 'completed' && o.status !== 'cancelled');
                        const completedList = orders.filter(o => !o.archived && (o.status === 'completed' || o.status === 'cancelled'));
                        const archivedList = orders.filter(o => o.archived === true);

                        let currentList = ordersTab === 'active' 
                          ? activeList 
                          : ordersTab === 'completed' 
                            ? completedList 
                            : archivedList;

                        if (ordersSearchTerm) {
                          const term = ordersSearchTerm.toLowerCase();
                          currentList = currentList.filter(o => {
                            const idMatch = o.id?.toLowerCase().includes(term);
                            const nameMatch = o.clientInfo?.name?.toLowerCase().includes(term);
                            const phoneMatch = o.clientInfo?.phone?.toLowerCase().includes(term);
                            const addressMatch = o.clientInfo?.address?.toLowerCase().includes(term);
                            const valueMatch = o.total?.toString().includes(term);
                            const itemsMatch = o.items?.some(it => it.name?.toLowerCase().includes(term));
                            const paymentMatch = o.paymentMethod?.toLowerCase().includes(term);
                            const statusMatch = o.status?.toLowerCase().includes(term);
                            
                            return idMatch || nameMatch || phoneMatch || addressMatch || valueMatch || itemsMatch || paymentMatch || statusMatch;
                          });
                        }

                        if (currentList.length === 0) {
                          return (
                            <div className="py-20 text-center text-stone-400 bg-white rounded-3xl border border-dashed border-stone-200">
                              {ordersTab === 'active' && "Nenhum pedido ativo no momento."}
                              {ordersTab === 'completed' && "Não há pedidos concluídos ou cancelados hoje para arquivar."}
                              {ordersTab === 'archived' && (ordersSearchTerm ? "Nenhum pedido encontrado para a sua busca." : "Nenhum pedido arquivado ainda.")}
                            </div>
                          );
                        }

                        return currentList.map(order => (
                          <div key={order.id} className="bg-white p-6 rounded-[32px] shadow-sm border border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                  order.status === 'pending' ? 'bg-orange-100 text-orange-600' : 
                                  order.status === 'preparing' ? 'bg-blue-100 text-blue-600' :
                                  order.status === 'shipped' ? 'bg-purple-100 text-purple-600' :
                                  order.status === 'cancelled' ? 'bg-red-100 text-red-600' :
                                  'bg-green-100 text-green-600'
                                }`}>
                                  {order.status === 'pending' ? 'Pendente' : 
                                   order.status === 'preparing' ? 'Preparando' :
                                   order.status === 'shipped' ? 'Em Entrega' :
                                   order.status === 'cancelled' ? 'Cancelado' :
                                   'Finalizado'}
                                </span>
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                  order.source === 'whatsapp_ia'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-purple-50 text-amarena-purple'
                                }`}>
                                  {order.source === 'whatsapp_ia' ? '🤖 WhatsApp IA' : '📱 App'}
                                </span>
                                {order.archived && (
                                  <span className="px-3 py-1 bg-stone-100 text-stone-500 rounded-full text-[10px] font-bold uppercase tracking-widest">
                                    Arquivado
                                  </span>
                                )}
                                <span className="text-stone-400 text-xs font-medium">
                                  #{order.id.slice(-6)} • {new Date(order.createdAt).toLocaleDateString('pt-BR')} - {new Date(order.createdAt).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}
                                </span>
                              </div>
                              <div className="space-y-1">
                                {order.items.map((it, idx) => (
                                  <p key={idx} className="text-stone-800 font-bold text-lg">{it.quantity}x {it.name}</p>
                                ))}
                              </div>
                              <p className="text-stone-400 text-sm mt-1 uppercase tracking-wider font-semibold">
                                {order.paymentMethod === 'card' ? 'Cartão Online' :
                                 order.paymentMethod === 'pix' || order.paymentMethod === 'PIX Manual' ? 'PIX' :
                                 order.paymentMethod === 'delivery_payment' ? 'Pagar na Entrega' :
                                 order.paymentMethod} • R$ {order.total.toFixed(2)}
                              </p>
                              {order.clientInfo && (
                                <div className="mt-3 flex items-start gap-2 bg-stone-50 p-4 rounded-2xl border border-stone-100">
                                   <MapPin size={16} className="text-amarena-red mt-0.5 flex-shrink-0" />
                                   <div>
                                      <div className="flex items-center gap-2 mb-1">
                                        <p className="text-xs font-black text-stone-800 uppercase tracking-wide">{order.clientInfo.name}</p>
                                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${order.clientInfo.deliveryType === 'delivery' ? 'bg-amarena-red text-white' : 'bg-stone-200 text-stone-600'}`}>
                                          {order.clientInfo.deliveryType === 'delivery' ? 'ENTREGA' : 'RETIRADA'}
                                        </span>
                                      </div>
                                      {order.clientInfo.deliveryType === 'delivery' && (
                                        <p className="text-xs font-medium text-stone-600 leading-normal mt-0.5">{order.clientInfo.address}</p>
                                      )}
                                      <p className="text-[10px] font-bold text-amarena-green mt-1">Tel: {order.clientInfo.phone}</p>
                                   </div>
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              {/* Flow: Pending -> Preparing -> Shipped -> Completed */}
                              {order.status === 'pending' && (
                                <button 
                                  onClick={async () => {
                                    await axios.patch(`/api/admin/orders/${order.id}`, { status: 'preparing' }, {
                                      headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                    });
                                    fetchOrders();
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-blue-500 text-white rounded-2xl hover:bg-blue-600 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <Package size={20} /> Preparar
                                </button>
                              )}
                              {order.status === 'preparing' && (
                                <button 
                                  onClick={async () => {
                                    await axios.patch(`/api/admin/orders/${order.id}`, { status: 'shipped' }, {
                                      headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                    });
                                    fetchOrders();
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-purple-500 text-white rounded-2xl hover:bg-purple-600 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <MapPin size={20} /> Saiu para Entrega
                                </button>
                              )}
                              {(order.status === 'shipped' || order.status === 'preparing') && (
                                <button 
                                  onClick={async () => {
                                    await axios.patch(`/api/admin/orders/${order.id}`, { status: 'completed' }, {
                                      headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                    });
                                    fetchOrders();
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-green-500 text-white rounded-2xl hover:bg-green-600 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <Check size={20} /> Entregue
                                </button>
                              )}
                              {(order.status === 'pending' || order.status === 'preparing') && (
                                <button 
                                  onClick={async () => {
                                    if (!confirm("Deseja realmente cancelar este pedido?")) return;
                                    await axios.patch(`/api/admin/orders/${order.id}`, { status: 'cancelled' }, {
                                      headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                    });
                                    fetchOrders();
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-red-100 text-red-600 rounded-2xl hover:bg-red-200 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <X size={20} /> Cancelar
                                </button>
                              )}
                              {(order.status === 'completed' || order.status === 'cancelled') && !order.archived && (
                                <button 
                                  onClick={async () => {
                                    try {
                                      setLoading(true);
                                      await axios.patch(`/api/admin/orders/${order.id}`, { archived: true }, {
                                        headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                      });
                                      fetchOrders();
                                      setToast({ message: "Pedido arquivado com sucesso!", visible: true });
                                      setTimeout(() => setToast({ message: '', visible: false }), 3000);
                                    } catch (err) {
                                      alert("Erro ao arquivar pedido.");
                                    } finally {
                                      setLoading(false);
                                    }
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-purple-50 text-amarena-purple rounded-2xl hover:bg-purple-100 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <Archive size={20} /> Arquivar
                                </button>
                              )}
                              {order.archived && (
                                <button 
                                  onClick={async () => {
                                    try {
                                      setLoading(true);
                                      await axios.patch(`/api/admin/orders/${order.id}`, { archived: false }, {
                                        headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                      });
                                      fetchOrders();
                                      setToast({ message: "Pedido restaurado!", visible: true });
                                      setTimeout(() => setToast({ message: '', visible: false }), 3000);
                                    } catch (err) {
                                      alert("Erro ao restaurar pedido.");
                                    } finally {
                                      setLoading(false);
                                    }
                                  }}
                                  className="flex-1 md:flex-none p-4 bg-stone-100 text-stone-600 rounded-2xl hover:bg-stone-200 transition-all font-bold flex items-center justify-center gap-2 text-sm"
                                >
                                  <RefreshCcw size={20} /> Desarquivar
                                </button>
                              )}
                              <button 
                                onClick={() => handlePrint(order)}
                                className="flex-1 md:flex-none p-4 bg-stone-800 text-white rounded-2xl hover:bg-black transition-all font-bold flex items-center justify-center gap-2 text-sm"
                              >
                                <Printer size={20} /> Imprimir
                              </button>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                )}

                {adminSection === 'addons' && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                     <div className="flex justify-between items-center mb-8">
                        <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">Gerenciar Adicionais</h2>
                        <button 
                          onClick={() => { setEditingProduct({ category: 'addon' }); setAdminSection('products'); }}
                          className="flex items-center gap-2 px-6 py-3 bg-amarena-red text-white rounded-2xl shadow-lg shadow-amarena-red/20 font-bold text-sm hover:translate-y-[-2px] transition-all"
                        >
                          <Plus size={18} /> Novo Adicional
                        </button>
                     </div>
                     <div className="bg-white rounded-[32px] border border-stone-100 overflow-x-auto shadow-sm">
                        <table className="w-full text-left">
                           <thead className="bg-stone-50 border-b border-stone-100 text-[10px] font-bold text-stone-400 uppercase tracking-widest">
                              <tr>
                                 <th className="px-6 py-4">Adicional</th>
                                 <th className="px-6 py-4">Preço</th>
                                 <th className="px-6 py-4 text-right whitespace-nowrap">Ações</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-stone-50">
                              {products.filter(p => p.category === 'addon').map(p => (
                                 <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                                    <td className="px-6 py-4 font-bold text-stone-800">{p.name}</td>
                                    <td className="px-6 py-4 font-bold text-stone-700">R$ {p.price.toFixed(2)}</td>
                                    <td className="px-6 py-4 text-right whitespace-nowrap flex gap-2 justify-end">
                                       <button 
                                         type="button"
                                         onClick={() => startEditingProduct(p)}
                                         title="Editar adicional"
                                         className="p-2 bg-stone-100 text-stone-500 hover:text-amarena-green hover:bg-green-50 rounded-lg transition-all cursor-pointer"
                                       >
                                          <Edit size={16} />
                                       </button>
                                       <button 
                                         type="button"
                                         onClick={() => handleDeleteProduct(p)}
                                         title="Excluir adicional"
                                         className="p-2 bg-stone-100 text-stone-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                                       >
                                          <Trash2 size={16} />
                                       </button>
                                    </td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
                )}
                {adminSection === 'settings' && (
                   <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                      <h2 className="text-3xl font-display font-bold text-stone-800 mb-8 uppercase tracking-tight">Configurações</h2>
                      <div className="bg-white p-8 rounded-[32px] shadow-sm border border-stone-100">
                        <div className="mb-8 p-6 bg-stone-50 rounded-[24px] border border-stone-100 flex items-center justify-between">
                          <div>
                             <h3 className="font-bold text-stone-800">Status da Loja</h3>
                             <p className="text-xs text-stone-500">Controle se a loja está aceitando novos pedidos</p>
                          </div>
                          <button 
                            onClick={() => setSettings({...settings, isStoreOpen: !(settings?.isStoreOpen ?? true)})}
                            className={`px-6 py-2 rounded-full font-black text-[10px] tracking-widest transition-all ${
                              (settings?.isStoreOpen ?? true) ? 'bg-amarena-green text-white shadow-lg shadow-amarena-green/20' : 'bg-stone-200 text-stone-400'
                            }`}
                          >
                             {(settings?.isStoreOpen ?? true) ? 'ABERTA' : 'FECHADA'}
                          </button>
                        </div>

                        <div className="mb-8 p-6 bg-purple-50/60 rounded-[24px] border border-amarena-purple/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <h3 className="font-bold text-stone-800">Sincronização Automática — Saipos</h3>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Atualiza preços e itens pausados a cada 15 min no App e no Atendente WhatsApp.
                            </p>
                            {settings?.saiposLastSyncSummary && (
                              <p className="text-[11px] font-semibold text-amarena-purple mt-1.5">
                                Última sincronização{settings.saiposLastSyncAt ? ` (${new Date(settings.saiposLastSyncAt).toLocaleString('pt-BR')})` : ''}: {settings.saiposLastSyncSummary}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={async (e) => {
                              const btn = e.currentTarget;
                              btn.disabled = true;
                              btn.textContent = 'SINCRONIZANDO...';
                              try {
                                const res = await axios.post('/api/admin/saipos/sync', {}, {
                                  headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                });
                                await Promise.all([fetchSettings(), fetchProducts()]);
                                showToast(`Saipos sincronizada! ${res.data?.summary || ''}`);
                              } catch (err: any) {
                                showToast(err?.response?.data?.error || 'Erro ao sincronizar com a Saipos', 'error');
                              } finally {
                                btn.disabled = false;
                                btn.textContent = '🔄 SINCRONIZAR SAIPOS AGORA';
                              }
                            }}
                            className="px-5 py-3 rounded-full font-black text-[11px] tracking-wider bg-amarena-purple text-white shadow-md hover:opacity-90 transition-all cursor-pointer flex-shrink-0"
                          >
                            🔄 SINCRONIZAR SAIPOS AGORA
                          </button>
                        </div>

                        <div className="mb-4">
                          <h3 className="font-bold text-stone-800">Preços e Pausa — Açaí no Copo</h3>
                          <p className="text-xs text-stone-400">Clique em ATIVO/PAUSADO para ocultar ou reativar um tamanho na hora</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           {[
                             { id: '300', label: 'Copo 300ml' },
                             { id: '400', label: 'Copo 400ml' },
                             { id: '500', label: 'Copo 500ml' },
                             { id: '700', label: 'Copo 700ml' }
                           ].map(({ id, label }) => {
                             const isPaused = (settings?.acaiDisabledSizes || []).includes(id);
                             return (
                               <div key={id} className={`p-4 rounded-2xl border-2 transition-all ${isPaused ? 'bg-red-50/40 border-red-200' : 'bg-stone-50 border-stone-100'}`}>
                                 <div className="flex items-center justify-between mb-2">
                                   <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">{label}</label>
                                   <button
                                     type="button"
                                     onClick={async () => {
                                       const prev = settings?.acaiDisabledSizes || [];
                                       const next = isPaused ? prev.filter(s => s !== id) : [...prev, id];
                                       setSettings({ ...settings, acaiDisabledSizes: next });
                                       try {
                                         await axios.put('/api/settings', { acaiDisabledSizes: next }, {
                                           headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                         });
                                         showToast(isPaused ? `${label} ativado!` : `${label} pausado!`);
                                       } catch {
                                         showToast('Clique em Salvar Configurações abaixo para confirmar.');
                                       }
                                     }}
                                     className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all ${
                                       isPaused ? 'bg-red-500 text-white' : 'bg-amarena-green text-white'
                                     }`}
                                   >
                                     {isPaused ? 'PAUSADO' : 'ATIVO'}
                                   </button>
                                 </div>
                                 <input 
                                   type="number"
                                   step="0.10"
                                   className="w-full p-3 bg-white rounded-xl border border-stone-200 outline-none font-bold text-stone-800"
                                   value={settings?.acai?.[id] ?? ''}
                                   onChange={e => setSettings({...settings, acai: {...settings?.acai, [id]: parseFloat(e.target.value)}})}
                                 />
                               </div>
                             );
                           })}
                        </div>

                        <h3 className="font-bold text-stone-800 mb-4 mt-8">Preços e Pausa — Açaí na Tigela</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           {[
                             { id: 'M500', label: 'Tigela 500ml (M)' },
                             { id: 'G800', label: 'Tigela 800ml (G)' }
                           ].map(({ id, label }) => {
                             const isPaused = (settings?.acaiDisabledSizes || []).includes(id);
                             return (
                               <div key={id} className={`p-4 rounded-2xl border-2 transition-all ${isPaused ? 'bg-red-50/40 border-red-200' : 'bg-stone-50 border-stone-100'}`}>
                                 <div className="flex items-center justify-between mb-2">
                                   <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">{label}</label>
                                   <button
                                     type="button"
                                     onClick={async () => {
                                       const prev = settings?.acaiDisabledSizes || [];
                                       const next = isPaused ? prev.filter(s => s !== id) : [...prev, id];
                                       setSettings({ ...settings, acaiDisabledSizes: next });
                                       try {
                                         await axios.put('/api/settings', { acaiDisabledSizes: next }, {
                                           headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                         });
                                         showToast(isPaused ? `${label} ativada!` : `${label} pausada!`);
                                       } catch {
                                         showToast('Clique em Salvar Configurações abaixo para confirmar.');
                                       }
                                     }}
                                     className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all ${
                                       isPaused ? 'bg-red-500 text-white' : 'bg-amarena-green text-white'
                                     }`}
                                   >
                                     {isPaused ? 'PAUSADO' : 'ATIVO'}
                                   </button>
                                 </div>
                                 <input 
                                   type="number"
                                   step="0.10"
                                   className="w-full p-3 bg-white rounded-xl border border-stone-200 outline-none font-bold text-stone-800"
                                   value={settings?.acai?.[id] ?? ''}
                                   onChange={e => setSettings({...settings, acai: {...settings?.acai, [id]: parseFloat(e.target.value)}})}
                                 />
                               </div>
                             );
                           })}
                        </div>

                        <h3 className="font-bold text-stone-800 mb-4 mt-8">Preços e Pausa — Milkshake</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           {[
                             { id: '300', label: 'Milkshake 300ml' },
                             { id: '400', label: 'Milkshake 400ml' },
                             { id: '500', label: 'Milkshake 500ml' },
                             { id: '700', label: 'Milkshake 700ml' }
                           ].map(({ id, label }) => {
                             const isPaused = (settings?.milkshakeDisabledSizes || []).includes(id);
                             return (
                               <div key={id} className={`p-4 rounded-2xl border-2 transition-all ${isPaused ? 'bg-red-50/40 border-red-200' : 'bg-stone-50 border-stone-100'}`}>
                                 <div className="flex items-center justify-between mb-2">
                                   <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">{label}</label>
                                   <button
                                     type="button"
                                     onClick={async () => {
                                       const prev = settings?.milkshakeDisabledSizes || [];
                                       const next = isPaused ? prev.filter(s => s !== id) : [...prev, id];
                                       setSettings({ ...settings, milkshakeDisabledSizes: next });
                                       try {
                                         await axios.put('/api/settings', { milkshakeDisabledSizes: next }, {
                                           headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                         });
                                         showToast(isPaused ? `${label} ativado!` : `${label} pausado!`);
                                       } catch {
                                         showToast('Clique em Salvar Configurações abaixo para confirmar.');
                                       }
                                     }}
                                     className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all ${
                                       isPaused ? 'bg-red-500 text-white' : 'bg-amarena-green text-white'
                                     }`}
                                   >
                                     {isPaused ? 'PAUSADO' : 'ATIVO'}
                                   </button>
                                 </div>
                                 <input 
                                   type="number"
                                   step="0.10"
                                   className="w-full p-3 bg-white rounded-xl border border-stone-200 outline-none font-bold text-stone-800"
                                   value={settings?.milkshake?.[id] ?? ''}
                                   onChange={e => setSettings({...settings, milkshake: {...settings?.milkshake, [id]: parseFloat(e.target.value)}})}
                                 />
                               </div>
                             );
                           })}
                        </div>

                        <h3 className="font-bold text-stone-800 mb-6 mt-8">Preços de Pote Personalizado</h3>
                         <div className="grid grid-cols-3 gap-4">
                           {['1L', '1.5L', '2L'].map(id => (
                             <div key={id} className="space-y-1">
                                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{id}</label>
                                <input 
                                  type="number"
                                  className="w-full p-3 bg-stone-50 rounded-xl outline-none"
                                  value={settings?.potePersonalizado?.[id] || ''}
                                  onChange={e => setSettings({...settings, potePersonalizado: {...settings?.potePersonalizado, [id]: parseFloat(e.target.value)}})}
                                />
                             </div>
                           ))}
                        </div>

                        {/* Promoção Persistente */}
                        <h3 className="font-bold text-stone-800 mb-6 mt-8 border-t pt-8">Promoção Persistente</h3>
                        <div className="space-y-4 mb-8">
                           <input type="text" placeholder="Título da Promoção (ex: Semana do Sorvete)" value={settings?.activePromotionTitle || ''} onChange={e => setSettings({...settings, activePromotionTitle: e.target.value})} className="w-full p-3 bg-stone-50 rounded-xl outline-none" />
                           <textarea placeholder="Descrição da Promoção" value={settings?.activePromotionBody || ''} onChange={e => setSettings({...settings, activePromotionBody: e.target.value})} className="w-full p-3 bg-stone-50 rounded-xl outline-none" />
                           <div className="flex flex-col gap-2">
                             <div className="flex gap-2">
                               <input type="text" placeholder="URL da Imagem de Destaque (Opcional)" value={settings?.activePromotionImage || ''} onChange={e => setSettings({...settings, activePromotionImage: e.target.value})} className="w-full p-3 bg-stone-50 rounded-xl outline-none" />
                               <label className="bg-stone-200 text-stone-600 px-4 py-3 rounded-xl font-bold cursor-pointer hover:bg-stone-300 transition-colors flex items-center justify-center whitespace-nowrap">
                                 Upload
                                 <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                                   if (e.target.files && e.target.files[0]) {
                                     try {
                                       const base64 = await resizePromoImage(e.target.files[0]);
                                       setSettings({...settings, activePromotionImage: base64});
                                     } catch (err) {
                                       console.error(err);
                                     }
                                   }
                                 }} />
                               </label>
                             </div>
                             {settings?.activePromotionImage && settings.activePromotionImage.startsWith('data:image') && (
                                <button onClick={() => setSettings({...settings, activePromotionImage: ''})} className="text-xs text-red-500 font-bold self-start uppercase tracking-widest hover:underline mt-1">
                                  Remover Imagem
                                </button>
                             )}
                           </div>
                        </div>

                        {/* Notificações (Ephemeral) */}
                        <h3 className="font-bold text-stone-800 mb-6 mt-8 border-t pt-8">Enviar Push Agora</h3>
                        <div className="space-y-4">
                           <input type="text" placeholder="Título" value={promoTitle} onChange={e => setPromoTitle(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl outline-none" />
                           <textarea placeholder="Mensagem" value={promoBody} onChange={e => setPromoBody(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl outline-none" />
                           <button 
                             onClick={async () => {
                               try {
                                 await axios.post('/api/admin/push-notification', { title: promoTitle, body: promoBody }, {
                                    headers: { Authorization: `Bearer ${localStorage.getItem('amarena_admin_token')}` }
                                 });
                                 alert('Notificação enviada!');
                                 setPromoTitle('');
                                 setPromoBody('');
                               } catch (error) {
                                 console.error("Notificação error:", error);
                                 alert('Erro ao enviar notificação.');
                               }
                             }}
                             className="w-full p-4 bg-amarena-red text-white rounded-2xl font-bold hover:bg-amarena-dark-red transition-all"
                           >
                            Enviar Promoção para Usuários
                           </button>
                        </div>
                                                <h3 className="font-bold text-stone-800 mb-6 mt-8">Entrega (Taxa e Tempo Estimado)</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Valor da Taxa de Entrega (R$)</label>
                            <input 
                              type="number"
                              className="w-full p-3 bg-stone-50 rounded-xl outline-none"
                              value={settings?.deliveryFee || ''}
                              onChange={e => setSettings({...settings, deliveryFee: parseFloat(e.target.value)})}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Tempo Estimado de Entrega</label>
                            <input 
                              type="text"
                              placeholder="Ex: 30 a 50 min"
                              className="w-full p-3 bg-stone-50 rounded-xl outline-none font-semibold text-stone-800"
                              value={settings?.deliveryTime ?? '30 a 50 min'}
                              onChange={e => setSettings({...settings, deliveryTime: e.target.value})}
                            />
                          </div>
                        </div>
                        <div className="space-y-6 mt-8">
                          {(['acai', 'milkshake'] as const).map(cat => (
                            <div key={cat}>
                              <label className="text-xs font-bold text-stone-500 uppercase">{cat === 'acai' ? 'Adicionais Pagos no Açaí' : 'Adicionais no Milkshake'}</label>
                              <div className="mt-2 text-sm text-stone-600 bg-stone-50 p-4 rounded-xl">
                                Selecione os adicionais:
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  {products.filter(p => p.category === 'addon').map(addon => (
                                    <label key={addon.id} className="flex items-center gap-2">
                                      <input 
                                        type="checkbox"
                                        checked={(settings?.[`${cat}Addons` as keyof AppSettings] as string[] || []).includes(addon.name)}
                                        onChange={e => {
                                          const prev = (settings?.[`${cat}Addons` as keyof AppSettings] as string[] || []);
                                          const next = e.target.checked 
                                            ? [...prev, addon.name]
                                            : prev.filter(n => n !== addon.name);
                                          setSettings({...settings, [`${cat}Addons`]: next});
                                        }}
                                      />
                                      {addon.name}
                                    </label>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Gerenciar Opções Gratuitas de Açaí (Laranjas e Verdes) */}
                        <div className="border-t border-stone-200 pt-8 mt-8">
                          <h3 className="font-bold text-stone-800 text-lg mb-2">
                            Opções Gratuitas do Açaí (Laranjas e Verdes)
                          </h3>
                          <p className="text-xs text-stone-500 mb-6">
                            Gerencie os acompanhamentos Laranjas e Verdes. Adicione novas opções ou clique no "X" para remover qualquer item.
                          </p>

                          <div className="space-y-6">
                            {/* Opções Laranjas */}
                            <div className="p-5 bg-amarena-orange/5 border border-amarena-orange/20 rounded-2xl">
                              <h4 className="font-bold text-amarena-orange text-sm uppercase tracking-wider mb-2 flex items-center justify-between">
                                <span>Opções Laranjas</span>
                                <span className="text-xs text-stone-500 font-normal">({acaiOptions.laranjas.length} itens)</span>
                              </h4>

                              <div className="flex gap-2 mb-4">
                                <input
                                  type="text"
                                  placeholder="Nova opção laranja..."
                                  value={newLaranjaInput}
                                  onChange={e => setNewLaranjaInput(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = newLaranjaInput.trim();
                                      if (val && !acaiOptions.laranjas.includes(val)) {
                                        const updated = [...acaiOptions.laranjas, val];
                                        setSettings({ ...settings, acaiLaranjas: updated });
                                        setNewLaranjaInput('');
                                      }
                                    }
                                  }}
                                  className="flex-1 p-3 bg-white border border-stone-200 rounded-xl text-sm outline-none focus:border-amarena-orange"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val = newLaranjaInput.trim();
                                    if (val && !acaiOptions.laranjas.includes(val)) {
                                      const updated = [...acaiOptions.laranjas, val];
                                      setSettings({ ...settings, acaiLaranjas: updated });
                                      setNewLaranjaInput('');
                                    }
                                  }}
                                  className="px-5 py-3 bg-amarena-orange text-white rounded-xl font-bold text-xs uppercase hover:brightness-110 transition-all flex items-center gap-1"
                                >
                                  <Plus size={16} /> Adicionar
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-1">
                                {acaiOptions.laranjas.map(item => (
                                  <span
                                    key={item}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-amarena-orange/30 text-amarena-orange font-bold text-xs rounded-xl shadow-xs"
                                  >
                                    {item}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = acaiOptions.laranjas.filter(i => i !== item);
                                        setSettings({ ...settings, acaiLaranjas: updated });
                                      }}
                                      className="text-stone-400 hover:text-red-500 p-0.5 rounded-full hover:bg-stone-100 transition-colors"
                                      title="Remover opção"
                                    >
                                      <X size={14} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Opções Verdes */}
                            <div className="p-5 bg-amarena-green/5 border border-amarena-green/20 rounded-2xl">
                              <h4 className="font-bold text-amarena-green text-sm uppercase tracking-wider mb-2 flex items-center justify-between">
                                <span>Opções Verdes</span>
                                <span className="text-xs text-stone-500 font-normal">({acaiOptions.verdes.length} itens)</span>
                              </h4>

                              <div className="flex gap-2 mb-4">
                                <input
                                  type="text"
                                  placeholder="Nova opção verde..."
                                  value={newVerdeInput}
                                  onChange={e => setNewVerdeInput(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = newVerdeInput.trim();
                                      if (val && !acaiOptions.verdes.includes(val)) {
                                        const updated = [...acaiOptions.verdes, val];
                                        setSettings({ ...settings, acaiVerdes: updated });
                                        setNewVerdeInput('');
                                      }
                                    }
                                  }}
                                  className="flex-1 p-3 bg-white border border-stone-200 rounded-xl text-sm outline-none focus:border-amarena-green"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val = newVerdeInput.trim();
                                    if (val && !acaiOptions.verdes.includes(val)) {
                                      const updated = [...acaiOptions.verdes, val];
                                      setSettings({ ...settings, acaiVerdes: updated });
                                      setNewVerdeInput('');
                                    }
                                  }}
                                  className="px-5 py-3 bg-amarena-green text-white rounded-xl font-bold text-xs uppercase hover:brightness-110 transition-all flex items-center gap-1"
                                >
                                  <Plus size={16} /> Adicionar
                                </button>
                              </div>

                              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-1">
                                {acaiOptions.verdes.map(item => (
                                  <span
                                    key={item}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-amarena-green/30 text-amarena-green font-bold text-xs rounded-xl shadow-xs"
                                  >
                                    {item}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = acaiOptions.verdes.filter(i => i !== item);
                                        setSettings({ ...settings, acaiVerdes: updated });
                                      }}
                                      className="text-stone-400 hover:text-red-500 p-0.5 rounded-full hover:bg-stone-100 transition-colors"
                                      title="Remover opção"
                                    >
                                      <X size={14} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={async () => {
                            const token = localStorage.getItem('amarena_admin_token');
                            try {
                              await axios.put('/api/settings', settings, { 
                                headers: { Authorization: `Bearer ${token}` } 
                              });
                              alert('Configurações salvas com sucesso!');
                              await fetchSettings(); // Refresh UI
                            } catch (error) {
                              console.error("Save error:", error);
                              alert('Erro ao salvar configurações.');
                            }
                          }}
                          className="mt-6 w-full p-4 bg-amarena-red text-white font-bold rounded-xl"
                        >
                          Salvar Configurações
                        </button>
                      </div>
                   </div>
                )}
                {adminSection === 'products' && (
                  <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                    <h2 className="text-3xl font-display font-bold text-stone-800 mb-8 uppercase tracking-tight">Gerenciar Produtos</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                       <div
                         ref={productFormRef}
                         className={`lg:col-span-4 bg-white p-6 rounded-[32px] shadow-sm border-2 h-fit sticky top-6 transition-all ${
                           editingProduct?.id ? 'border-amarena-red ring-4 ring-amarena-red/10' : 'border-stone-100'
                         }`}
                       >
                          <h3 className="text-xl font-bold mb-6 flex items-center justify-between gap-2">
                             <span className="flex items-center gap-2">
                               {editingProduct?.id ? <Edit size={20} className="text-amarena-red" /> : <Package size={20} className="text-amarena-red" />}
                               {editingProduct?.id ? 'Editar Produto' : 'Novo Produto'}
                             </span>
                             {editingProduct?.id && (
                               <span className="text-[10px] font-black uppercase bg-red-50 text-amarena-red px-2.5 py-1 rounded-full">
                                 Editando
                               </span>
                             )}
                          </h3>
                          <form onSubmit={handleProductSubmit} className="space-y-4">
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Nome do Produto</label>
                               <input 
                                 type="text" 
                                 placeholder="Ex: Sorvete de Morango" 
                                 value={editingProduct?.name || ''}
                                 onChange={e => setEditingProduct(prev => ({ ...prev, name: e.target.value }))}
                                 className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium" 
                                 required
                               />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                               <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Categoria</label>
                                  <select 
                                    value={editingProduct?.category || 'sorvete'}
                                    onChange={e => setEditingProduct(prev => ({ ...prev, category: e.target.value as Product['category'], subcategory: e.target.value === 'picole' ? 'frutas' : undefined }))}
                                    className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium appearance-none"
                                  >
                                    {productCategories.map(cat => (
                                      <option key={cat} value={cat}>
                                        {cat === 'acai' ? 'Açaí' : 
                                         cat === 'picole' ? 'Picolé' :
                                         cat === 'promos' ? 'Promoções' :
                                         cat === 'sorvete' ? 'Sorvete' :
                                         cat === 'potes' ? 'Potes' :
                                         cat === 'milkshake' ? 'Milkshake' :
                                         cat === 'potePersonalizado' ? 'Monte seu Pote' :
                                         cat === 'addon' ? 'Adicional' :
                                         (cat as string).charAt(0).toUpperCase() + (cat as string).slice(1)}
                                      </option>
                                    ))}
                                  </select>
                               </div>
                               {editingProduct?.category === 'picole' && (
                                 <div className="space-y-1">
                                   <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Subcategoria</label>
                                   <select 
                                     value={editingProduct?.subcategory || 'frutas'}
                                     onChange={e => setEditingProduct(prev => ({ ...prev, subcategory: e.target.value as Product['subcategory'] }))}
                                     className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium appearance-none"
                                   >
                                     {picoleSubcategories.map(sub => (
                                       <option key={sub.id} value={sub.id}>{sub.label}</option>
                                     ))}
                                   </select>
                                 </div>
                               )}
                               <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Preço (R$)</label>
                                  <input 
                                    type="number" 
                                    step="0.01"
                                    placeholder="0,00" 
                                    value={editingProduct?.price !== undefined && !Number.isNaN(editingProduct.price) ? editingProduct.price : ''}
                                    onChange={e => setEditingProduct(prev => ({ ...prev, price: e.target.value === '' ? undefined : parseFloat(e.target.value) }))}
                                    className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium" 
                                    required
                                  />
                               </div>
                            </div>

                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Imagem do Produto (Upload ou Drag & Drop)</label>
                               <div 
                                 onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                 onDragLeave={() => setIsDragging(false)}
                                 onDrop={(e) => {
                                   e.preventDefault();
                                   setIsDragging(false);
                                   const file = e.dataTransfer.files[0];
                                   if (file && file.type.startsWith('image/')) handleImageUpload(file);
                                 }}
                                 className={`relative group w-full h-40 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-2 overflow-hidden ${isDragging ? 'border-amarena-red bg-amarena-red/5' : 'border-stone-200 bg-stone-50 hover:bg-stone-100'}`}
                               >
                                 {editingProduct?.image ? (
                                   <>
                                     <img src={editingProduct.image} className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-20 transition-opacity" referrerPolicy="no-referrer" />
                                     <div className="relative flex flex-col items-center gap-1 z-10">
                                        <Check size={24} className="text-amarena-red bg-white rounded-full p-1" />
                                        <p className="text-[10px] font-bold text-stone-600">Imagem Carregada</p>
                                        <p className="text-[9px] text-stone-400">Solte outra para trocar</p>
                                     </div>
                                   </>
                                 ) : (
                                   <>
                                     <div className="p-3 bg-white rounded-xl shadow-sm text-stone-400 group-hover:text-amarena-red transition-colors">
                                        <Upload size={20} />
                                     </div>
                                     <div className="text-center">
                                       <p className="text-[10px] font-bold text-stone-500">Arraste a imagem aqui</p>
                                       <p className="text-[9px] text-stone-400">ou clique para selecionar</p>
                                     </div>
                                   </>
                                 )}
                                 <input 
                                   type="file" 
                                   accept="image/*"
                                   className="absolute inset-0 opacity-0 cursor-pointer"
                                   onChange={(e) => {
                                     const file = e.target.files?.[0];
                                     if (file) handleImageUpload(file);
                                   }}
                                 />
                               </div>
                             </div>

                             <div className="flex items-center gap-3 p-4 bg-stone-50 rounded-2xl">
                               <button
                                 type="button"
                                 onClick={() => setEditingProduct(prev => ({ ...prev, active: !(prev?.active ?? true) }))}
                                 className={`w-12 h-6 rounded-full transition-all relative ${ (editingProduct?.active ?? true) ? 'bg-amarena-green' : 'bg-stone-300' }`}
                               >
                                 <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${ (editingProduct?.active ?? true) ? 'left-7' : 'left-1' }`} />
                               </button>
                               <span className="text-xs font-bold text-stone-600 uppercase">
                                 { (editingProduct?.active ?? true) ? 'Produto Disponível' : 'Produto de Temporada (Oculto)' }
                               </span>
                             </div>

                             <div className="pt-2 flex gap-3">
                               <Button 
                                 loading={loading} 
                                 className="flex-1 h-14 shadow-[0_10px_25px_-5px_rgba(150,18,29,0.4)] text-base font-black tracking-wide"
                               >
                                  {editingProduct?.id ? 'Salvar Alterações' : 'Criar Produto'}
                               </Button>
                               {editingProduct && (
                                 <button 
                                   type="button"
                                   onClick={() => setEditingProduct(null)}
                                   className="w-14 h-14 bg-stone-100 text-stone-400 rounded-2xl hover:bg-stone-200 transition-all flex items-center justify-center shadow-inner"
                                 >
                                   <X size={24} />
                                 </button>
                               )}
                            </div>
                          </form>
                       </div>

                       <div className="lg:col-span-8 space-y-4">
                          <div className="bg-white rounded-[32px] border border-stone-100 overflow-x-auto shadow-sm">
                             <table className="w-full text-left">
                                <thead className="bg-stone-50 border-b border-stone-100 text-[10px] font-bold text-stone-400 uppercase tracking-widest">
                                   <tr>
                                      <th className="px-6 py-4">Produto</th>
                                      <th className="px-6 py-4">Categoria</th>
                                      <th className="px-6 py-4">Preço</th>
                                       <th className="px-6 py-4">Status</th>
                                      <th className="px-4 py-4 text-right whitespace-nowrap">Ações</th>
                                   </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-50">
                                   {products.length === 0 ? (
                                     <tr>
                                        <td colSpan={5} className="px-6 py-20 text-center text-stone-400 italic">Nenhum produto cadastrado.</td>
                                     </tr>
                                   ) : (
                                     products.map(p => (
                                       <tr key={p.id} className="hover:bg-stone-50/50 transition-colors group">
                                          <td className="px-6 py-4">
                                             <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-stone-100 rounded-xl overflow-hidden flex-shrink-0">
                                                   {p.image ? (
                                                     <img src={p.image} className="w-full h-full object-cover" alt={p.name} referrerPolicy="no-referrer" />
                                                   ) : (
                                                     <div className="w-full h-full flex items-center justify-center text-stone-300">
                                                        <Package size={16} />
                                                     </div>
                                                   )}
                                                </div>
                                                <span className="font-bold text-stone-800">{p.name}</span>
                                             </div>
                                          </td>
                                          <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-stone-100 rounded-lg text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                                               {p.category === 'acai' ? 'Açaí' : 
                                                p.category === 'picole' ? 'Picolé' :
                                                p.category === 'promos' ? 'Promoções' :
                                                p.category === 'sorvete' ? 'Sorvete' :
                                                p.category === 'potes' ? 'Potes' :
                                                p.category === 'milkshake' ? 'Milkshake' :
                                                p.category === 'potePersonalizado' ? 'Monte seu Pote' :
                                                p.category === 'addon' ? 'Adicional' :
                                                ((p.category as any)?.charAt(0).toUpperCase() + (p.category as any)?.slice(1)) || 'Sem categoria'}
                                            </span>
                                          </td>
                                          <td className="px-6 py-4 font-bold text-stone-700">R$ {p.price.toFixed(2)}</td>
                                           <td className="px-6 py-4">
                                              <button 
                                                type="button"
                                                onClick={() => toggleProductActive(p)}
                                                title="Clique para alternar entre Disponível e Indisponível"
                                                className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm cursor-pointer active:scale-95 ${ (p.active ?? true) ? 'bg-green-50 text-amarena-green border-green-200 hover:bg-green-100' : 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100' }`}
                                              >
                                                { (p.active ?? true) ? 'Disponível' : 'Indisponível' }
                                              </button>
                                           </td>
                                          <td className="px-4 py-4 text-right whitespace-nowrap">
                                             <div className="flex justify-end gap-1.5">
                                                <button 
                                                  type="button"
                                                  onClick={() => startEditingProduct(p)}
                                                  title="Editar produto"
                                                  className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all shadow-sm cursor-pointer ${
                                                    editingProduct?.id === (p.id || (p as any)._id)
                                                      ? 'bg-amarena-green text-white'
                                                      : 'bg-stone-100 text-stone-600 hover:text-amarena-green hover:bg-green-50'
                                                  }`}
                                                >
                                                  <Edit size={15} />
                                                </button>
                                                <button 
                                                  type="button"
                                                  onClick={() => handleDeleteProduct(p)}
                                                  title="Excluir produto"
                                                  className="w-9 h-9 flex items-center justify-center bg-stone-100 text-stone-600 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shadow-sm cursor-pointer"
                                                >
                                                  <Trash2 size={15} />
                                                </button>
                                             </div>
                                          </td>
                                       </tr>
                                     ))
                                   )}
                                </tbody>
                             </table>
                          </div>
                       </div>
                    </div>
                  </div>
                )}
               </div>
            </main>
          </div>
        );

      case 'checkout': {
        const deliveryFee = deliveryType === 'delivery' ? (settings?.deliveryFee || 0) : 0;
        const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) + deliveryFee;
        const pixKey = "45.057.040/0001-08";

        const finishOrder = async (method: string) => {
          if (!clientName || !clientPhone) {
            showToast("Preencha seu Nome e Telefone!");
            return;
          }

          if (deliveryType === 'delivery' && (!address || !addressNumber || !neighborhood)) {
            showToast("Preencha o endereço completo!");
            return;
          }
          
          saveClientData();

          try {
            setLoading(true);
            if (!isStoreOpen) {
              alert("Desculpe, o delivery está fechado no momento. Nosso horário de funcionamento é das 12h às 21h.");
              setLoading(false);
              return;
            }
            if (settings?.isKitchenPaused && cart.some(i => isKitchenPrepItem(i.name))) {
              alert("Açaí e Milkshake estão pausados por alguns minutinhos por alta demanda na cozinha! Remova-os para fechar apenas Sorvetes, Picolés ou Potes, ou aguarde um pouquinho.");
              setLoading(false);
              return;
            }

            const res = await axios.post('/api/orders', {
              items: cart,
              total: total,
              deliveryFee: deliveryFee,
              paymentMethod: method,
              changeFor: changeFor ? parseFloat(changeFor.replace(',', '.')) : 0,
              clientInfo: {
                name: clientName,
                phone: clientPhone,
                deliveryType,
                address: deliveryType === 'delivery' ? `${address}, ${addressNumber} ${apartment ? `- Apt ${apartment}` : ''} ${neighborhood ? `- Bairro ${neighborhood}` : ''}` : 'Retirada na Sorveteria'
              }
            });
            setLastOrderId(res.data.id);
            fetchUserOrders();
            setCurrentScreen('success');
            setCart([]);
            setSelectedSize(null);
            setSelections([]);
          } catch (err: any) {
            console.error("Order error:", err);
            showToast("Erro ao enviar pedido. Tente novamente.");
          } finally {
            setLoading(false);
          }
        };

        return (
          <div className="px-6 py-10 animate-in fade-in zoom-in-95 duration-500 no-print">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-display font-bold text-stone-800 uppercase tracking-tight">Finalizar</h2>
              <button onClick={() => setCurrentScreen('home')} className="p-2 bg-stone-100 rounded-xl">
                <X />
              </button>
            </div>

            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-stone-100 mb-8">
              <h3 className="font-bold text-stone-800 mb-4">Seus dados</h3>
              <div className="space-y-3">
                 <input type="text" placeholder="Nome Completo" value={clientName} onChange={e => setClientName(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" />
                 <input type="tel" placeholder="Telefone (Obrigatório)" value={clientPhone} onChange={e => setClientPhone(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" required />
                 
                 <div className="grid grid-cols-2 gap-3 mb-2">
                    <button 
                      onClick={() => setDeliveryType('delivery')} 
                      className={`flex flex-col items-center justify-center p-5 rounded-[24px] font-bold border-2 transition-all ${
                        deliveryType === 'delivery' 
                        ? 'bg-primary/10 border-primary text-primary shadow-sm' 
                        : 'bg-white border-stone-200 text-stone-400 hover:border-primary/30'
                      }`}
                    >
                      <Truck size={28} className="mb-2" />
                      <span className="text-sm tracking-wide uppercase">Entrega</span>
                    </button>
                    <button 
                      onClick={() => setDeliveryType('pickup')} 
                      className={`flex flex-col items-center justify-center p-5 rounded-[24px] font-bold border-2 transition-all ${
                        deliveryType === 'pickup' 
                        ? 'bg-primary/10 border-primary text-primary shadow-sm' 
                        : 'bg-white border-stone-200 text-stone-400 hover:border-primary/30'
                      }`}
                    >
                      <MapPin size={28} className="mb-2" />
                      <span className="text-sm tracking-wide uppercase">Retirada</span>
                    </button>
                 </div>
                 
                 {deliveryType === 'delivery' && (
                    <>
                       <input type="text" placeholder="Rua / Avenida" value={address} onChange={e => setAddress(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" />
                       <div className="grid grid-cols-2 gap-2">
                          <input type="text" placeholder="Número" value={addressNumber} onChange={e => setAddressNumber(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" />
                          <input type="text" placeholder="Apto (Opcional)" value={apartment} onChange={e => setApartment(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" />
                       </div>
                       <input type="text" placeholder="Bairro" value={neighborhood} onChange={e => setNeighborhood(e.target.value)} className="w-full p-4 bg-stone-50 rounded-2xl border border-stone-100 outline-none" />
                    </>
                 )}
              </div>
            </div>

            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-stone-100 mb-8">
              <div className="flex items-center gap-3 mb-4">
                <ShoppingBag className="text-primary" />
                <h3 className="font-bold text-stone-800">Seu Pedido</h3>
              </div>
              {cart.length === 0 ? (
                <div className="text-center text-stone-400 py-4 text-sm font-medium">Seu carrinho está vazio</div>
              ) : cart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-3 border-b border-stone-50 last:border-0 grow">
                  <span className="text-stone-600 font-medium pr-4">{item.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-stone-800 whitespace-nowrap">R$ {item.price.toFixed(2)}</span>
                    <button 
                      onClick={() => {
                        const newCart = cart.filter((_, i) => i !== idx);
                        setCart(newCart);
                        if (newCart.length === 0) {
                          setCurrentScreen('home');
                          showToast('Carrinho vazio');
                        }
                      }}
                      className="text-stone-300 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50"
                      title="Remover item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {deliveryFee > 0 && (
                <div className="flex justify-between items-center py-2">
                 <span className="text-stone-500 font-medium">Taxa de Entrega</span>
                 <span className="font-bold text-stone-800">R$ {deliveryFee.toFixed(2)}</span>
                </div>
              )}
              {deliveryType === 'delivery' && (
                <div className="flex justify-between items-center py-2">
                 <span className="text-stone-500 font-medium">⏱️ Previsão de Entrega</span>
                 <span className="font-bold text-amarena-dark-red">{settings?.deliveryTime || '30 a 50 min'}</span>
                </div>
              )}
              <div className="mt-4 pt-4 border-t-2 border-stone-100 flex justify-between items-center">
                 <span className="text-stone-400 font-bold uppercase text-[10px] tracking-widest">Total Geral</span>
                 <span className="text-2xl font-display font-bold text-primary">R$ {total.toFixed(2)}</span>
              </div>
            </div>

            <h3 className="text-xl font-display font-bold text-stone-800 mb-4 px-2">Forma de Pagamento</h3>
            <div className="space-y-3">
              {/* Opção 1: Cartão na Entrega (Levar Maquininha) */}
              <button 
                type="button"
                onClick={() => setPaymentMethod('card_delivery')}
                className={`w-full p-5 rounded-3xl border-2 transition-all flex items-center justify-between cursor-pointer ${paymentMethod === 'card_delivery' ? 'border-amarena-green bg-amarena-green/5 shadow-sm' : 'border-stone-100 bg-white hover:border-stone-200'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${paymentMethod === 'card_delivery' ? 'bg-amarena-green text-white' : 'bg-stone-100 text-stone-500'}`}>
                    <CreditCard size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-stone-800 text-base">Cartão de Crédito ou Débito</p>
                    <p className="text-xs text-amarena-green font-semibold">💳 O motoboy leva a maquininha</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'card_delivery' ? 'border-amarena-green bg-amarena-green text-white' : 'border-stone-300'}`}>
                  {paymentMethod === 'card_delivery' && <Check size={14} strokeWidth={3} />}
                </div>
              </button>

              {/* Opção 2: PIX com Chave CNPJ */}
              <button 
                type="button"
                onClick={() => setPaymentMethod('pix')}
                className={`w-full p-5 rounded-3xl border-2 transition-all flex items-center justify-between cursor-pointer ${paymentMethod === 'pix' ? 'border-primary bg-primary/5 shadow-sm' : 'border-stone-100 bg-white hover:border-stone-200'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${paymentMethod === 'pix' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-500'}`}>
                    <QrCode size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-stone-800 text-base">PIX (Chave CNPJ)</p>
                    <p className="text-xs text-stone-400">Transferência rápida no app do seu banco</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'pix' ? 'border-primary bg-primary text-white' : 'border-stone-300'}`}>
                  {paymentMethod === 'pix' && <Check size={14} strokeWidth={3} />}
                </div>
              </button>

              {/* Opção 3: Dinheiro na Entrega */}
              <button 
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`w-full p-5 rounded-3xl border-2 transition-all flex items-center justify-between cursor-pointer ${paymentMethod === 'cash' ? 'border-amber-600 bg-amber-50/50 shadow-sm' : 'border-stone-100 bg-white hover:border-stone-200'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${paymentMethod === 'cash' ? 'bg-amber-600 text-white' : 'bg-stone-100 text-stone-500'}`}>
                    <Banknote size={24} />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-stone-800 text-base">Dinheiro na Entrega</p>
                    <p className="text-xs text-stone-400">Pague diretamente ao entregador</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'cash' ? 'border-amber-600 bg-amber-600 text-white' : 'border-stone-300'}`}>
                  {paymentMethod === 'cash' && <Check size={14} strokeWidth={3} />}
                </div>
              </button>
            </div>

            <div className="mt-6">
              {paymentMethod === 'card_delivery' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-900 text-sm flex items-start gap-3">
                    <CreditCard className="text-emerald-700 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                      <p className="font-bold">Pagamento na Entrega</p>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        O entregador levará a maquininha até você. Aceitamos Débito, Crédito e aproximação de todas as bandeiras.
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="secondary" 
                    loading={loading} 
                    className="w-full py-5 text-xl shadow-xl shadow-amarena-green/20 bg-amarena-green text-white font-bold rounded-2xl cursor-pointer" 
                    onClick={() => finishOrder('Cartão (Levar Maquininha)')}
                  >
                    Confirmar Pedido (Levar Maquininha)
                  </Button>
                </motion.div>
              )}

              {paymentMethod === 'pix' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="bg-white rounded-3xl p-6 border-2 border-primary/20 text-center shadow-sm">
                    <p className="text-xs uppercase tracking-wider font-bold text-stone-400 mb-1">Chave PIX Oficial (CNPJ)</p>
                    <div 
                      onClick={() => { 
                        navigator.clipboard.writeText("45.057.040/0001-08"); 
                        setPixCopied(true); 
                        setTimeout(() => setPixCopied(false), 2500); 
                      }}
                      className="bg-primary/10 border-2 border-primary/30 p-4 rounded-2xl font-mono font-bold text-stone-800 flex justify-between items-center cursor-pointer hover:bg-primary/15 transition-colors mb-3"
                    >
                      <div className="text-left">
                        <span className="text-base sm:text-lg font-black text-primary block">45.057.040/0001-08</span>
                        <span className="text-xs text-stone-500 font-sans block">Amarena Sorvetes • J & E Sorveterias Ltda.</span>
                      </div>
                      <button type="button" className="bg-amarena-red text-white px-3.5 py-2.5 rounded-xl ml-2 flex-shrink-0 shadow-sm cursor-pointer flex items-center gap-1.5 font-sans text-xs font-bold">
                        {pixCopied ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar</>}
                      </button>
                    </div>
                    {pixCopied && (
                      <p className="text-primary text-xs font-bold animate-bounce mb-2">✓ Chave CNPJ copiada com sucesso!</p>
                    )}
                    <div className="text-left bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-xs text-stone-600 space-y-1">
                      <p><strong>1.</strong> Copie a chave CNPJ acima e faça a transferência no seu banco.</p>
                      <p><strong>2.</strong> Valor total: <strong className="text-primary text-sm">R$ {total.toFixed(2)}</strong></p>
                      <p><strong>3.</strong> Clique em <strong>Confirmar Pedido</strong> abaixo e apresente o comprovante ao entregador.</p>
                    </div>
                  </div>
                  <Button 
                    variant="primary" 
                    loading={loading} 
                    className="w-full py-5 text-xl shadow-xl shadow-primary/20 bg-primary text-white font-bold rounded-2xl cursor-pointer" 
                    onClick={() => finishOrder('PIX (Chave CNPJ)')}
                  >
                    Confirmar Pedido com PIX
                  </Button>
                </motion.div>
              )}

              {paymentMethod === 'cash' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900 text-sm">
                    <p className="font-bold mb-2">Precisa de troco?</p>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-500">R$</span>
                      <input 
                        type="text" 
                        placeholder="Ex: 50,00 (ou deixe em branco se não precisar)" 
                        value={changeFor} 
                        onChange={e => setChangeFor(e.target.value)} 
                        className="w-full p-3 bg-white rounded-xl border border-amber-300 outline-none text-sm font-medium"
                      />
                    </div>
                  </div>
                  <Button 
                    loading={loading} 
                    className="w-full py-5 text-xl shadow-xl shadow-amber-600/20 bg-amber-600 text-white font-bold rounded-2xl cursor-pointer" 
                    onClick={() => finishOrder(changeFor ? `Dinheiro (Troco para R$ ${changeFor})` : 'Dinheiro')}
                  >
                    Confirmar Pedido em Dinheiro
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        );
      }

      case 'success':
        return (
          <div className="px-6 py-10 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-700 min-h-screen bg-white">
            <div className="w-32 h-32 bg-amarena-green/10 rounded-full flex items-center justify-center mb-8 relative">
               <motion.div 
                 initial={{ scale: 0 }}
                 animate={{ scale: 1 }}
                 transition={{ type: "spring", damping: 12 }}
                 className="bg-amarena-green p-6 rounded-full text-white shadow-xl shadow-amarena-green/20"
               >
                 <Check size={48} strokeWidth={4} />
               </motion.div>
               
               {/* Ripple effect */}
               <motion.div 
                 initial={{ scale: 0.8, opacity: 0.5 }}
                 animate={{ scale: 1.5, opacity: 0 }}
                 transition={{ repeat: Infinity, duration: 1.5 }}
                 className="absolute inset-0 bg-amarena-green rounded-full"
               />
            </div>
            
            <h2 className="text-4xl font-brand text-stone-800 mb-4">Pedido Recebido!</h2>
            <p className="text-stone-500 mb-8 max-w-xs leading-relaxed">Nossa equipe já está preparando sua delícia artesanal. Você será notificado quando estiver pronto.</p>
            
            {/* Loyalty Micro-feedback */}
            {clientPhone && (
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="w-full max-w-sm mb-8"
              >
                <div className="bg-stone-50 p-6 rounded-[32px] border border-stone-100 flex items-center gap-4">
                   <div className="w-12 h-12 bg-amarena-red rounded-2xl flex items-center justify-center text-white shadow-lg">
                      <Star size={24} className="fill-white" />
                   </div>
                   <div className="text-left">
                      <p className="text-xs font-black text-stone-400 uppercase tracking-widest leading-none mb-1">Fidelidade Amarena</p>
                      <p className="text-sm font-bold text-stone-800">Você ganhou +1 ponto hoje!</p>
                      <div className="flex gap-1 mt-2">
                         {Array.from({ length: 10 }).map((_, i) => (
                           <div key={i} className={`h-1 flex-1 rounded-full ${i < ((userOrders.filter(o => o.status === 'completed').length + 1) % 10 || 10) ? 'bg-amarena-red' : 'bg-stone-200'}`} />
                         ))}
                      </div>
                   </div>
                </div>
              </motion.div>
            )}

            <div className="bg-stone-100 px-8 py-4 rounded-[28px] mb-8 border border-stone-200/50">
               <p className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] mb-1">Acompanhe pelo ID</p>
               <p className="text-3xl font-brand text-stone-800">#{String(lastOrderId).slice(-4).toUpperCase()}</p>
            </div>

            {lastOrderId && (
              <div className="w-full max-w-sm">
                <OrderLiveTracker orderId={lastOrderId} />
              </div>
            )}

            <div className="w-full mt-10 max-w-sm">
              <Button onClick={() => setCurrentScreen('home')} variant="orange" className="w-full h-14 rounded-2xl shadow-xl shadow-amarena-orange/20">
                Voltar à Página Inicial
              </Button>
              <button 
                onClick={() => setCurrentScreen('history')}
                className="mt-4 text-[10px] font-black text-stone-400 uppercase tracking-widest hover:text-amarena-red transition-colors flex items-center justify-center gap-2 w-full"
              >
                <History size={14} /> Ver histórico completo
              </button>
            </div>
          </div>
        );

      case 'history': {
        return <OrderHistory clientPhone={clientPhone} clientName={clientName} setCurrentScreen={setCurrentScreen} setCart={setCart} setViewingTicket={setViewingTicket} />;
      }

      default:
        return (
          <div className="px-6 py-20 flex flex-col items-center justify-center text-center no-print">
            <div className="bg-stone-100 p-8 rounded-full mb-6 text-stone-400">
              <IceCream size={48} />
            </div>
            <h2 className="text-2xl font-bold text-stone-800 mb-2 uppercase tracking-tight">Em Breve</h2>
            <p className="text-stone-500 mb-8">Esta seção está sendo preparada.</p>
            <Button onClick={() => setCurrentScreen('home')} variant="outline">Voltar</Button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans selection:bg-primary/20 selection:text-primary">
      {currentScreen === 'success' && <Confetti />}
      <AnimatePresence>
        {isInitialLoading && <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.5 }}><SplashScreen /></motion.div>}
      </AnimatePresence>
      
      {/* Dynamic Animated Background Moved inside container */}
      
      {/* Actual App Container */}
      <div className={`w-full ${currentScreen === 'admin' ? 'h-screen' : 'max-w-4xl min-h-screen relative'} bg-white/15 backdrop-blur-[2px] shadow-premium relative overflow-x-hidden transition-all duration-500 border-x border-amarena/10 z-10 no-print`}>
        <AnimatedBackground />
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen + (isAdminLoggedIn ? adminSection : '')}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="h-full"
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>

        {/* Footer Branding (Hidden in Admin and Print) */}
        {!['admin', 'checkout', 'success'].includes(currentScreen) && (
          <footer className="py-12 flex flex-col items-center opacity-30 select-none no-print">
            <div className="pointer-events-none flex flex-col items-center">
              <Logo />
              <div className="mt-4 flex gap-4 text-primary">
                <IceCream size={16} />
                <IceCream size={16} />
                <IceCream size={16} />
              </div>
            </div>
            <button 
              onClick={() => setCurrentScreen('admin')}
              className="mt-8 text-[10px] uppercase font-black tracking-widest text-stone-400 hover:text-amarena-red transition-colors cursor-pointer px-4 py-2"
            >
              Acesso Administrativo
            </button>
          </footer>
        )}
      </div>

      <AnimatePresence>
        {viewingTicket && (
          <ModernTicket order={viewingTicket} onDismiss={() => setViewingTicket(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast.visible && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[999999] bg-stone-900/90 backdrop-blur-md text-white px-6 py-4 rounded-[24px] shadow-2xl flex items-center gap-3 font-bold pointer-events-none border border-white/10"
          >
            <div className="bg-amarena-green p-1.5 rounded-lg text-white">
              <ShoppingCart size={18} />
            </div>
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actual Hidden Ticket for Browser Printing */}
      <OrderTicket order={printOrder} />

      <AnimatePresence>
        {showPromoModal && settings?.activePromotionImage && (
          <motion.div 
            key="promo-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ zIndex: 999999 }}
            className="fixed inset-0 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowPromoModal(false)}
          >
            <motion.div 
              key="promo-modal-content"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-stone-900 rounded-[32px] overflow-hidden w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative w-full overflow-hidden bg-stone-800 flex items-center justify-center flex-1">
                <img 
                  src={settings.activePromotionImage} 
                  alt={settings.activePromotionTitle}
                  className="w-full h-auto max-h-[75vh] object-contain"
                />
                <button 
                  onClick={() => setShowPromoModal(false)}
                  className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors backdrop-blur-md"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 text-center shrink-0">
                <h3 className="font-bold text-2xl mb-2 text-white">{settings.activePromotionTitle}</h3>
                <p className="text-stone-300 text-sm">{settings.activePromotionBody}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
        
        {/* Fullscreen Image Modal */}
        {selectedImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          >
            <button 
              onClick={() => setSelectedImage(null)}
              className="absolute top-6 right-6 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
            >
              <X size={32} />
            </button>
            <motion.img 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={selectedImage.src}
              alt={selectedImage.alt}
              className="w-auto h-auto max-w-[95vw] max-h-[90vh] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Raiz: Editar Produto (sempre centralizado na tela, fora de scroll/motion) */}
      {isAdminLoggedIn && editingProduct?.id && (
        <div
          style={{ zIndex: 99990 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white rounded-[32px] p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-stone-100 my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-50 text-amarena-red flex items-center justify-center">
                  <Edit size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-stone-800">Editar Produto</h3>
                  <p className="text-xs text-stone-400">Altere nome, preço, foto ou disponibilidade</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-10 h-10 rounded-xl bg-stone-100 text-stone-500 hover:bg-stone-200 flex items-center justify-center cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Nome do Produto</label>
                <input
                  type="text"
                  value={editingProduct.name || ''}
                  onChange={e => setEditingProduct(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-bold text-stone-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Categoria</label>
                  <select
                    value={editingProduct.category || 'sorvete'}
                    onChange={e => setEditingProduct(prev => ({ ...prev, category: e.target.value as Product['category'], subcategory: e.target.value === 'picole' ? 'frutas' : undefined }))}
                    className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-semibold text-stone-800"
                  >
                    {productCategories.map(cat => (
                      <option key={cat} value={cat}>
                        {cat === 'acai' ? 'Açaí' :
                         cat === 'picole' ? 'Picolé' :
                         cat === 'promos' ? 'Promoções' :
                         cat === 'sorvete' ? 'Sorvete' :
                         cat === 'potes' ? 'Potes' :
                         cat === 'milkshake' ? 'Milkshake' :
                         cat === 'potePersonalizado' ? 'Monte seu Pote' :
                         cat === 'addon' ? 'Adicional' :
                         (cat as string).charAt(0).toUpperCase() + (cat as string).slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Preço (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.price !== undefined && !Number.isNaN(editingProduct.price) ? editingProduct.price : ''}
                    onChange={e => setEditingProduct(prev => ({ ...prev, price: e.target.value === '' ? undefined : parseFloat(e.target.value) }))}
                    className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-bold text-stone-800"
                    required
                  />
                </div>
              </div>

              {editingProduct.category === 'picole' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Subcategoria de Picolé</label>
                  <select
                    value={editingProduct.subcategory || 'frutas'}
                    onChange={e => setEditingProduct(prev => ({ ...prev, subcategory: e.target.value as Product['subcategory'] }))}
                    className="w-full p-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 font-semibold text-stone-800"
                  >
                    {picoleSubcategories.map(sub => (
                      <option key={sub.id} value={sub.id}>{sub.label}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-1">Imagem do Produto (Clique para trocar)</label>
                <div className="relative group w-full h-36 rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50 hover:bg-stone-100 flex flex-col items-center justify-center overflow-hidden">
                  {editingProduct.image ? (
                    <>
                      <img src={editingProduct.image} className="absolute inset-0 w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" />
                      <span className="relative z-10 bg-white/90 px-3 py-1.5 rounded-xl text-xs font-bold text-stone-700 shadow-sm">Clique para trocar a imagem</span>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-stone-500">Clique para selecionar imagem</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl">
                <span className="text-xs font-bold text-stone-700 uppercase">
                  {(editingProduct.active ?? true) ? 'Produto Disponível' : 'Produto Indisponível (Oculto)'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingProduct(prev => ({ ...prev, active: !(prev?.active ?? true) }))}
                  className={`w-12 h-6 rounded-full transition-all relative cursor-pointer ${(editingProduct.active ?? true) ? 'bg-amarena-green' : 'bg-stone-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${(editingProduct.active ?? true) ? 'left-7' : 'left-1'}`} />
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 py-4 rounded-2xl bg-stone-100 text-stone-600 font-bold text-sm hover:bg-stone-200 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <Button
                  loading={loading}
                  className="flex-1 py-4 text-base font-black tracking-wide shadow-lg shadow-amarena-red/20"
                >
                  Salvar Alterações
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Raiz: Confirmação de Exclusão (sempre centralizado na tela, fora de scroll/motion) */}
      {productToDelete && (
        <div
          style={{ zIndex: 99995 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !isDeletingProduct && setProductToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-stone-100 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center flex-shrink-0">
                <Trash2 size={24} />
              </div>
              <div>
                <h4 className="font-bold text-stone-800 text-lg">Excluir produto?</h4>
                <p className="text-xs text-stone-500">Esta ação não pode ser desfeita.</p>
              </div>
            </div>
            <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-100">
              <p className="font-bold text-stone-800 text-sm">{productToDelete.name}</p>
              <p className="text-xs text-stone-500 mt-0.5">R$ {Number(productToDelete.price || 0).toFixed(2)}</p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={() => setProductToDelete(null)}
                className="flex-1 py-3.5 rounded-2xl bg-stone-100 text-stone-600 font-bold text-sm hover:bg-stone-200 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={confirmDeleteProduct}
                className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 transition-all shadow-md shadow-red-500/20 cursor-pointer disabled:opacity-50"
              >
                {isDeletingProduct ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
