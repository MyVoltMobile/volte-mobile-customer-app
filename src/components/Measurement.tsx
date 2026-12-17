import {useEffect,useState} from "react";
import {AppState,Platform,Switch,Text,View,useColorScheme} from "react-native";
import * as SecureStore from "expo-secure-store";
import {getSupabaseClient} from "@/lib/auth/supabase";
import {useCustomerSession} from "@/lib/customer/customer-session-provider";

const storage=(id:string)=>"vm.measure.1."+id;
async function request(op:string,key?:string){
 const url=process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/,"");
 if(!url?.startsWith("https://"))throw Error();
 const token=(await getSupabaseClient().auth.getSession()).data.session?.access_token;
 if(!token)throw Error();
 const r=await fetch(url+"/api/public/growth",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({channel:"android",op,key})});
 if(!r.ok)throw Error();
 return r.json();
}
async function record(id:string){
 const name=storage(id);
 const key=await SecureStore.getItemAsync(name);
 if(!key)return;
 if(key.startsWith("remove:")){
 if((await request("withdraw",key.slice(7))).ok&&await SecureStore.getItemAsync(name)===key)await SecureStore.deleteItemAsync(name);
 return;
 }
 if((await request("allow",key)).ok&&await SecureStore.getItemAsync(name)===key)await request("open",key);
}
export function AppMeasurement(){
 const id=useCustomerSession().customer?.id;
 useEffect(()=>{
 if(!id||Platform.OS!=="android")return;
 const open=()=>{void record(id).catch(()=>{})};
 open();
 const sub=AppState.addEventListener("change",state=>{if(state==="active")open()});
 return ()=>sub.remove();
 },[id]);
 return null;
}
export function MeasurementChoice({id}:{id:string}){
 const [on,set]=useState(false),[busy,lock]=useState(true),[message,say]=useState("");
 const name=storage(id);
 const color=useColorScheme()==="dark"?"#fff":"#161618";
 useEffect(()=>{if(Platform.OS==="android")SecureStore.getItemAsync(name).then(k=>{set(!!k&&!k.startsWith("remove:"));lock(false)}).catch(()=>say("Unable to read privacy preferences."))},[name]);
 if(Platform.OS!=="android")return null;
 async function change(enable:boolean){
 lock(true);say("");
 try{
 if(enable){
 const {key}=await request("issue");
 if(typeof key!=="string"||key.length!==36)throw Error();
 await SecureStore.setItemAsync(name,key);set(true);
 await record(id);
 }else{
 const k=await SecureStore.getItemAsync(name);
 if(k){await SecureStore.setItemAsync(name,"remove:"+k);set(false);await record(id)}
 }
 }catch{say("Could not finish syncing. Reopen the app when online.")}
 finally{lock(false)}
 }
 return <View style={{padding:18,borderRadius:16,backgroundColor:color==="#fff"?"#1d1d20":"#f4f4f6",gap:10}}>
 <Text style={{color,fontSize:17,fontWeight:"600"}}>App measurement</Text>
 <Text style={{color,lineHeight:21}}>Allow VoLTE Mobile to count signed-in app opens on this device for 30 days. No activity is sent to ad networks. Turn this off to delete the activity.</Text>
 <Switch accessibilityLabel="Allow app measurement" trackColor={{true:"#ab0058"}} disabled={busy} value={on} onValueChange={change}/>
 {!!message&&<Text style={{color}}>{message}</Text>}</View>
}