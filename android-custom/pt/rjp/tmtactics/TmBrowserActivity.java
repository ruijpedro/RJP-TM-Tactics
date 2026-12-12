package pt.rjp.tmtactics;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;

/**
 * Browser dedicado apenas ao Trophy Manager. O utilizador inicia sessão diretamente
 * no site oficial (cookies isolados do Edge) e autoriza a importação premindo um botão.
 * Sem JavascriptInterface, sem exportar cookies ou passwords, sem pedidos automáticos.
 */
public class TmBrowserActivity extends Activity {
    private WebView web;
    private TextView pageLabel;
    private final String START = "https://trophymanager.com/players/";
    private final String HOME = "https://trophymanager.com/home/";
    private boolean allowed(Uri uri) {
        if(uri == null || !"https".equalsIgnoreCase(uri.getScheme())) return false;
        String host = uri.getHost();
        return "trophymanager.com".equalsIgnoreCase(host) || "www.trophymanager.com".equalsIgnoreCase(host);
    }
    private int dp(int v){return (int)(getResources().getDisplayMetrics().density*v+.5f);}
    private Button button(String caption){
        Button b=new Button(this);b.setText(caption);b.setTextColor(Color.WHITE);b.setAllCaps(false);
        b.setTextSize(12);b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(26,82,65)));
        return b;
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(9,42,36));
        getWindow().setNavigationBarColor(Color.rgb(9,42,36));
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.rgb(8,34,29));
        LinearLayout bar=new LinearLayout(this);bar.setOrientation(LinearLayout.HORIZONTAL);bar.setPadding(dp(4),dp(3),dp(4),dp(3));
        Button back=button("‹ Voltar"),players=button("Plantel"),importer=button("✓ Plantel"),close=button("Fechar");
        Button home=button("Início TM"),preview=button("⇩ Preview"),match=button("⇩ Jogo"),rival=button("⇩ Rival");
        bar.addView(back,new LinearLayout.LayoutParams(0,dp(47),1));
        bar.addView(players,new LinearLayout.LayoutParams(0,dp(47),1));
        bar.addView(importer,new LinearLayout.LayoutParams(0,dp(47),1.3f));
        bar.addView(close,new LinearLayout.LayoutParams(0,dp(47),1));
        LinearLayout bar2=new LinearLayout(this);bar2.setOrientation(LinearLayout.HORIZONTAL);
        bar2.setPadding(dp(4),0,dp(4),dp(2));
        bar2.addView(home,new LinearLayout.LayoutParams(0,dp(42),1));
        bar2.addView(preview,new LinearLayout.LayoutParams(0,dp(42),1.2f));
        bar2.addView(match,new LinearLayout.LayoutParams(0,dp(42),1));
        bar2.addView(rival,new LinearLayout.LayoutParams(0,dp(42),1));
        final String intentMode=getIntent().getStringExtra("start_page");
        final boolean focusedPreview="preview".equals(intentMode);
        final boolean focusedReport="report".equals(intentMode);
        final Button focusedImport=button(focusedPreview?"⇩ IMPORTAR PRÉ-JOGO":focusedReport?"⇩ IMPORTAR PÓS-JOGO":"⇩ Importar página TM");
        pageLabel=new TextView(this);pageLabel.setTextColor(Color.rgb(202,235,213));pageLabel.setTextSize(11);
        pageLabel.setPadding(dp(12),dp(4),dp(12),dp(6));pageLabel.setText("TM — inicia sessão e abre Plantel → Jogadores");
        web=new WebView(this);WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(true);settings.setBuiltInZoomControls(true);settings.setDisplayZoomControls(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
                if(!req.isForMainFrame())return false;
                Uri uri=req.getUrl();
                if(allowed(uri))return false;
                try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException ignored){}
                return true;
            }
            @Override public void onPageFinished(WebView view,String url){
                pageLabel.setText("TM · "+url.replace("https://", "").replace("www.",""));
            }
        });
        root.addView(bar);root.addView(bar2);
        if(focusedPreview||focusedReport){
            root.addView(focusedImport,new LinearLayout.LayoutParams(-1,dp(49)));
            focusedImport.setOnClickListener(v->{if(focusedPreview)capturePreview();else captureMatch();});
            pageLabel.setText(focusedPreview?
                "TM → Calendário → Preview do próximo jogo → ⇩ IMPORTAR PRÉ-JOGO":
                "TM → jogo concluído → Relatório final → ⇩ IMPORTAR PÓS-JOGO");
        }
        Button profile=button("⇩ Importar perfil do jogador");
        root.addView(profile,new LinearLayout.LayoutParams(-1,dp(42)));
        profile.setOnClickListener(v->capturePlayer());root.addView(pageLabel);
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        back.setOnClickListener(v->{if(web.canGoBack())web.goBack();else finish();});
        players.setOnClickListener(v->web.loadUrl(START));
        importer.setOnClickListener(v->importNow());
        home.setOnClickListener(v->web.loadUrl(HOME));
        preview.setOnClickListener(v->capturePreview());
        match.setOnClickListener(v->captureMatch());
        rival.setOnClickListener(v->captureRival());
        close.setOnClickListener(v->finish());
        web.loadUrl("market".equals(intentMode)?"https://trophymanager.com/transfer/":
            ("home".equals(intentMode)||focusedPreview||focusedReport)?HOME:START);
    }
    /** Apenas após clique, e apenas se a página atual expuser uma lista pública com atributos.
     * Não tentamos descobrir dados privados nem inferir atletas a partir do nome do clube.
     * O utilizador confirma a identidade do clube ao regressar à RJP. */
    private void captureRival(){
        String u=web.getUrl();
        if(u==null||!allowed(Uri.parse(u))){
            Toast.makeText(this,"Abre uma página pública do clube rival no TM.",Toast.LENGTH_LONG).show();return;
        }
        if(Uri.parse(u).getPath().startsWith("/players/")){
            Toast.makeText(this,"Esta página pode ser o TEU plantel. Abre primeiro o clube adversário.",Toast.LENGTH_LONG).show();return;
        }
        String js="(function(){try{var a=(typeof players_ar!=='undefined'?players_ar:window.players_ar);"+
          "if(!Array.isArray(a)||!a.length)return JSON.stringify({error:'Esta página não expõe os atributos do plantel rival. Usa a importação JSON na RJP.'});"+
          "return JSON.stringify({url:location.href,title:document.title,players:a.slice(0,160)});"+
          "}catch(e){return JSON.stringify({error:String(e.message||e)});}})()";
        web.evaluateJavascript(js,value->{
            try{
                Object decoded=new JSONTokener(value).nextValue();
                if(!(decoded instanceof String))throw new Exception("Resposta inesperada.");
                JSONObject payload=new JSONObject((String)decoded);
                if(payload.has("error"))throw new Exception(payload.optString("error"));
                if(payload.toString().length()>2_000_000)throw new Exception("O plantel excede o limite de importação.");
                JSONArray arr=payload.getJSONArray("players");if(arr.length()<1)throw new Exception("Sem jogadores disponíveis.");
                new AlertDialog.Builder(this).setTitle("Possível plantel adversário")
                  .setMessage("Foram encontrados "+arr.length()+" jogadores nesta página. Importar para revisão? Terás de confirmar na RJP que pertencem ao adversário. Não altera o Trophy Manager.")
                  .setNegativeButton("Cancelar",null)
                  .setPositiveButton("Rever na RJP",(d,w)->{
                      getSharedPreferences(TMBridgePlugin.STORE,MODE_PRIVATE).edit().putString(TMBridgePlugin.PENDING_RIVAL,payload.toString()).apply();
                      finish();
                  }).show();
            }catch(Exception ex){new AlertDialog.Builder(this).setTitle("Plantel rival").setMessage(ex.getMessage()).setPositiveButton("OK",null).show();}
        });
    }

    private void capturePlayer(){
        String u=web.getUrl();
        if(u==null||!allowed(Uri.parse(u))){Toast.makeText(this,"Abre o perfil oficial do jogador.",Toast.LENGTH_LONG).show();return;}
        String js="(function(){try{var m=location.pathname.match(/^\\/players\\/(\\d+)/);if(!m)return JSON.stringify({error:'Abre o perfil individual do jogador.'});var rows=Array.from(document.querySelectorAll('tr')).slice(0,300).map(function(r){return Array.from(r.querySelectorAll('td,th')).map(function(c){var imgs=Array.from(c.querySelectorAll('img')).map(function(i){return [i.alt,i.title,i.getAttribute('src'),i.className].join(' ')});return {text:c.innerText.trim(),icons:imgs,classes:Array.from(c.querySelectorAll('[class]')).map(function(e){return e.className}).filter(function(x){return typeof x==='string'&&/star|silver|gold/i.test(x)}).slice(0,10)};})});return JSON.stringify({kind:'marketPlayer',url:location.href,title:document.title,text:document.body.innerText.slice(0,25000),rows:rows,id:m[1]});}catch(e){return JSON.stringify({error:String(e.message||e)})}})()";
        web.evaluateJavascript(js,value->{
            try{
                Object decoded=new JSONTokener(value).nextValue();
                if(!(decoded instanceof String))throw new Exception("Resposta inesperada.");
                JSONObject payload=new JSONObject((String)decoded);
                if(payload.has("error"))throw new Exception(payload.optString("error"));
                if(payload.toString().length()>500000)throw new Exception("Perfil demasiado grande.");
                getSharedPreferences(TMBridgePlugin.STORE,MODE_PRIVATE).edit().putString(TMBridgePlugin.PENDING_PREVIEW,payload.toString()).apply();
                finish();
            }catch(Exception ex){new AlertDialog.Builder(this).setTitle("Importar jogador").setMessage(ex.getMessage()).setPositiveButton("OK",null).show();}
        });
    }
    private void capturePreview(){
        String u=web.getUrl();
        if(u==null||!allowed(Uri.parse(u))){
            Toast.makeText(this,"Abre a antevisão no site oficial do TM.",Toast.LENGTH_LONG).show();return;
        }
        // Leitura exclusivamente após toque, no WebView do domínio oficial. Sem ler cookies ou credenciais.
        String js="(function(){try{"+
          "var t=document.body?document.body.innerText:'';"+
          "var s=(typeof SESSION!=='undefined'?SESSION:window.SESSION)||{};"+
          "return JSON.stringify({kind:'previewCapture',captureType:'preview',title:document.title,url:location.href,text:t.slice(0,25000),club:s.clubname||''});"+
          "}catch(e){return JSON.stringify({error:String(e.message||e)});}})()";
        web.evaluateJavascript(js,value->{
            try{
                Object decoded=new JSONTokener(value).nextValue();
                if(!(decoded instanceof String))throw new Exception("Resposta inesperada.");
                JSONObject payload=new JSONObject((String)decoded);
                if(payload.has("error"))throw new Exception(payload.optString("error"));
                if(payload.optString("text").trim().length()<30)throw new Exception("A página ainda não carregou ou não tem texto. Abre o Preview do próximo jogo.");
                String snapshot=(payload.optString("title")+" "+payload.optString("text")).toLowerCase(java.util.Locale.ROOT);
                if(!(snapshot.contains("preview")||snapshot.contains("antevis")||snapshot.contains("próximo jogo")||
                     snapshot.contains("proximo jogo")||snapshot.contains("next match")||snapshot.contains("calendário")||
                     snapshot.contains("calendar")||snapshot.contains("fixture")))
                    throw new Exception("Abre o Preview ou calendário do próximo jogo. A página atual não é uma antevisão.");
                if(payload.toString().length()>130000)throw new Exception("A página é demasiado grande.");
                new AlertDialog.Builder(this)
                  .setTitle("Importar página TM")
                  .setMessage("A APP irá analisar localmente o texto visível desta página. Confirma o adversário no ecrã seguinte. Não serão lidas passwords nem enviados dados a servidores externos.")
                  .setNegativeButton("Cancelar",null)
                  .setPositiveButton("Importar",(dialog,which)->{
                      getSharedPreferences(TMBridgePlugin.STORE,MODE_PRIVATE).edit().putString(TMBridgePlugin.PENDING_PREVIEW,payload.toString()).apply();
                      Toast.makeText(this,"Antevisão enviada para análise local.",Toast.LENGTH_SHORT).show();
                      finish();
                  }).show();
            }catch(Exception ex){new AlertDialog.Builder(this).setTitle("Importação TM").setMessage(ex.getMessage()).setPositiveButton("OK",null).show();}
        });
    }
    /**
     * Leitura DOM sob ação do utilizador. Apenas URL oficial TM em HTTPS.
     * Extrai identificadores /players/{id}, nomes visíveis e classes DOM limitadas.
     * NÃO lê cookies, campos de formulário, passwords, scripts, HTML integral,
     * nem fornece ordens ao jogo. O utilizador valida os onze na RJP.
     */
    private void captureMatch(){
        String u=web.getUrl();
        if(u==null||!allowed(Uri.parse(u))){
            Toast.makeText(this,"Abre o jogo no domínio oficial do Trophy Manager.",Toast.LENGTH_LONG).show();return;
        }
        String js="""
            (function(){try{
              if(location.protocol!=='https:'||!['trophymanager.com','www.trophymanager.com'].includes(location.hostname))
                return JSON.stringify({error:'Origem não autorizada.'});
              var text=document.body?String(document.body.innerText||'').slice(0,25000):'';
              var nodes=Array.from(document.querySelectorAll('a[href], [data-player-id]')).slice(0,1800);
              var links=[],seen=new Set();
              for(var el of nodes){
                if(links.length>=180)break;
                var id=String(el.getAttribute('data-player-id')||'');
                if(!/^[0-9]{1,20}$/.test(id)){
                  var href=el.getAttribute('href')||'';
                  try{
                    var ref=new URL(href,location.href);
                    var parts=ref.pathname.split('/').filter(Boolean);
                    id=(ref.protocol==='https:'&&['trophymanager.com','www.trophymanager.com'].includes(ref.hostname)&&parts[0]==='players')?parts[1]:'';
                  }catch(_){id='';}
                }
                if(!/^[0-9]{1,20}$/.test(id))continue;
                var tags=[],node=el;
                for(var level=0;node&&node!==document.body&&level<6;node=node.parentElement,level++){
                  var c=typeof node.className==='string'?node.className:'';
                  var marker=[node.tagName||'',c.slice(0,120),String(node.id||'').slice(0,50),
                     String(node.getAttribute('data-role')||'').slice(0,35)].join(' ');
                  tags.push(marker.slice(0,180));
                }
                var key=id+'|'+tags.join('|');
                if(seen.has(key))continue;
                seen.add(key);
                links.push({playerId:id,name:String(el.innerText||el.title||'').trim().slice(0,90),tags:tags});
              }
              var s=(typeof SESSION!=='undefined'?SESSION:window.SESSION)||{};
              return JSON.stringify({kind:'matchDom',captureType:'post',url:location.origin+location.pathname,
                title:String(document.title||'').slice(0,160),club:String(s.clubname||'').slice(0,100),
                text:text,domLinks:links});
            }catch(e){return JSON.stringify({error:String(e.message||e)});}})()
            """;
        web.evaluateJavascript(js,value->{
            try{
                Object decoded=new JSONTokener(value).nextValue();
                if(!(decoded instanceof String))throw new Exception("Resposta da página inesperada.");
                JSONObject payload=new JSONObject((String)decoded);
                if(payload.has("error"))throw new Exception(payload.optString("error"));
                if(payload.optString("text").trim().length()<20)throw new Exception("Abre primeiro o relatório da partida.");
                String page=payload.optString("text").toLowerCase(java.util.Locale.ROOT);
                boolean reportHeader=page.contains("relatório do jogo")||page.contains("relatorio do jogo")||
                    page.contains("match report")||page.contains("game report");
                boolean ratingsHeader=page.contains("relatório dos jogadores")||
                    page.contains("relatorio dos jogadores")||page.contains("player report")||
                    page.contains("player ratings");
                if(!reportHeader||!ratingsHeader)
                    throw new Exception("Esta página ainda não é o relatório final. Abre o jogo concluído → Relatório e repete a importação.");
                if(payload.toString().length()>300000)throw new Exception("Dados demasiado extensos para importação.");
                int count=payload.optJSONArray("domLinks")==null?0:payload.optJSONArray("domLinks").length();
                new AlertDialog.Builder(this).setTitle("Ler relatório do jogo")
                  .setMessage("Encontradas "+count+" referências a jogadores na página. A RJP vai analisar os IDs e os elementos visíveis, mas exige a confirmação dos titulares. Não lê credenciais nem altera o TM.")
                  .setNegativeButton("Cancelar",null)
                  .setPositiveButton("Analisar na RJP",(d,w)->{
                      getSharedPreferences(TMBridgePlugin.STORE,MODE_PRIVATE).edit()
                        .putString(TMBridgePlugin.PENDING_PREVIEW,payload.toString()).apply();
                      finish();
                  }).show();
            }catch(Exception ex){
                new AlertDialog.Builder(this).setTitle("Ler jogo TM")
                  .setMessage(ex.getMessage()).setPositiveButton("OK",null).show();
            }
        });
    }

    private void importNow(){
        String u=web.getUrl();
        if(u==null||!allowed(Uri.parse(u))||!Uri.parse(u).getPath().startsWith("/players")){
            Toast.makeText(this,"Abre primeiro Plantel → Jogadores dentro do TM.",Toast.LENGTH_LONG).show();return;
        }
        // Executado APENAS no separador TM, depois de o utilizador clicar no botão.
        String js="(function(){try{var a=(typeof players_ar!=='undefined'?players_ar:window.players_ar);"+
          "if(!Array.isArray(a)||!a.length)return JSON.stringify({error:'Jogadores não disponíveis nesta página. Abre a lista do plantel.'});"+
          "var s=(typeof SESSION!=='undefined'?SESSION:window.SESSION)||{};"+
          "return JSON.stringify({players:a,club:s.clubname||'',clubCountry:s.country||''});"+
          "}catch(e){return JSON.stringify({error:String(e.message||e)});}})()";
        web.evaluateJavascript(js,value->{
            try{
                Object decoded=new JSONTokener(value).nextValue();
                if(!(decoded instanceof String))throw new Exception("Resposta inesperada do TM.");
                JSONObject payload=new JSONObject((String)decoded);
                if(payload.has("error"))throw new Exception(payload.optString("error"));
                JSONArray players=payload.getJSONArray("players");
                if(players.length()==0)throw new Exception("Não foram encontrados jogadores.");
                if(payload.toString().length()>2_000_000)throw new Exception("Plantel demasiado grande para importar.");
                getSharedPreferences(TMBridgePlugin.STORE,MODE_PRIVATE).edit().putString(TMBridgePlugin.PENDING,payload.toString()).apply();
                Toast.makeText(this,players.length()+" jogadores recolhidos!",Toast.LENGTH_SHORT).show();
                finish();
            }catch(Exception ex){new AlertDialog.Builder(this).setTitle("Importação TM").setMessage(ex.getMessage()).setPositiveButton("OK",null).show();}
        });
    }
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){
        if(web!=null){web.stopLoading();web.destroy();web=null;}
        super.onDestroy();
    }
}
