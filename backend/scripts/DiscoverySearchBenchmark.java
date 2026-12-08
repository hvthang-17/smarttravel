import java.sql.*;
import java.util.*;
public class DiscoverySearchBenchmark {
  record Scenario(String name,String search,String codes,Long min,Long max,int offset) {}
  static final List<Scenario> cases=List.of(
    new Scenario("rare_vi","hải đăng zxq","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0),
    new Scenario("rare_en","orbitalquasar","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0),
    new Scenario("common_vi","biển","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0),
    new Scenario("common_en","beach","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0),
    new Scenario("category_price","beach","'CHECKIN'",30000L,70000L,0),
    new Scenario("page_20","beach","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,480),
    new Scenario("page_160","beach","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,3840),
    new Scenario("missing","zznomatchq","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0),
    new Scenario("one_char","a","'BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE'",null,null,0));
  static String query(Scenario c,String candidates) {
    return "select d.*, c.* from destinations d join categories c on c.id=d.category_id where d.status='ACTIVE' and c.status='ACTIVE' and c.code in ("+c.codes+")"
      +(candidates.isEmpty()?"":" and d.id in ("+candidates+")")
      +" and (locate('"+c.search+"',lower(d.name))>0 or locate('"+c.search+"',lower(d.name_en))>0)"
      +(c.min==null?"":" and coalesce(d.price_max_vnd,d.price_min_vnd)>="+c.min)
      +(c.max==null?"":" and coalesce(d.price_min_vnd,d.price_max_vnd)<="+c.max)
      +" order by d.id limit 25 offset "+c.offset;
  }
  static long reads(Connection db) throws Exception {
    try(var s=db.createStatement();var r=s.executeQuery("show session status where Variable_name in ('Handler_read_key','Handler_read_next','Handler_read_rnd_next')")) {
      long sum=0;while(r.next())sum+=r.getLong(2);return sum;
    }
  }
  static List<Long> ids(Connection db,String sql) throws Exception {
    try(var s=db.createStatement();var r=s.executeQuery(sql)) {
      var ids=new ArrayList<Long>();while(r.next())ids.add(r.getLong(1));return ids;
    }
  }
  static List<Long> candidates(Connection db,String search) throws Exception {
    if(search.length()<4)return null;
    var grams=new ArrayList<String>();
    for(int i=0;i<search.length()-1;i++) {
      String gram=search.substring(i,i+2);if(gram.matches("[a-z0-9]{2}")&&!grams.contains(gram))grams.add(gram);
    }
    if(grams.isEmpty())return null;
    var exceptional=ids(db,"select id from destinations where discovery_requires_scan=1 limit 257");
    if(exceptional.size()>256)return null;
    var probes=new LinkedHashSet<>(List.of(grams.getLast(),grams.getFirst(),grams.get(grams.size()/2)));
    List<Long> best=null;
    for(String probe:probes) {
      var rows=ids(db,"select id from destinations where match(name,name_en) against ('"+probe+"' in boolean mode) limit 257");
      if(rows.size()<=256&&(best==null||rows.size()<best.size())){best=rows;if(best.size()<=32)break;}
    }
    if(best==null)return null;
    var combined=new LinkedHashSet<>(best);combined.addAll(exceptional);
    return combined.size()>256?null:new ArrayList<>(combined);
  }
  static List<Long> run(Connection db,Scenario scenario,boolean optimized) throws Exception {
    if(optimized&&scenario.search.length()>=4&&scenario.offset<=1024) {
      int window=Math.min(4096,Math.max(256,(scenario.offset+25)*4));
      var bounds=ids(db,"select id from destinations order by id limit 1 offset "+(window-1));
      if(bounds.isEmpty())return ids(db,query(scenario,""));
      var prefix=ids(db,query(scenario,"").replace(" order by d.id", " and d.id<="+bounds.getFirst()+" order by d.id"));
      if(prefix.size()>24)return prefix;
    } else if(optimized) return ids(db,query(scenario,""));
    var candidates=optimized?candidates(db,scenario.search):null;
    if(candidates!=null&&candidates.isEmpty())return List.of();
    String csv=candidates==null?"":String.join(",",candidates.stream().map(Object::toString).toList());
    return ids(db,query(scenario,csv));
  }
  public static void main(String[] args) throws Exception {
    System.setOut(new java.io.PrintStream(System.out,true,java.nio.charset.StandardCharsets.UTF_8));
    try(var db=DriverManager.getConnection("jdbc:mysql://127.0.0.1:13316/smarttravel_discovery_bench?useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=UTF-8", System.getenv().getOrDefault("SMARTTRAVEL_BENCH_USER","root"), System.getenv().getOrDefault("SMARTTRAVEL_BENCH_PASSWORD",""))) {
      boolean optimized=args.length>0;
      for(var c:cases) {
        String sql=query(c,"");
        System.out.println("SCENARIO "+c.name);
        if(optimized) {
          if(c.search.length()>=4&&c.offset<=1024) {
            int window=Math.min(4096,Math.max(256,(c.offset+25)*4));
            var bounds=ids(db,"select id from destinations order by id limit 1 offset "+(window-1));
            if(!bounds.isEmpty()) {
              String prefix=query(c,"").replace(" order by d.id"," and d.id<="+bounds.getFirst()+" order by d.id");
              System.out.println("PREFIX_EXPLAIN");
              try(var s=db.createStatement();var r=s.executeQuery("explain analyze "+prefix)){while(r.next())System.out.println(r.getString(1));}
            }
          }
          var selected=candidates(db,c.search);
          System.out.println("CANDIDATES "+(selected==null?"fallback":selected.size()));
          if(selected!=null&&!selected.isEmpty())sql=query(c,String.join(",",selected.stream().map(Object::toString).toList()));
        }
        try(var s=db.createStatement();var r=s.executeQuery("explain analyze "+sql)) {while(r.next())System.out.println(r.getString(1));}
        if(optimized&&!run(db,c,true).equals(run(db,c,false)))throw new AssertionError("IDs differ: "+c.name);
        var times=new ArrayList<Double>(); long rows=0; List<Long> ids=new ArrayList<>();
        for(int i=0;i<6;i++) {
          long before=reads(db),start=System.nanoTime();ids=run(db,c,optimized);
          double millis=(System.nanoTime()-start)/1e6;rows=reads(db)-before;
          if(i>0)times.add(millis);
        }
        Collections.sort(times);System.out.println("MEASURE "+c.name+" median_ms="+times.get(2)+" handler_reads="+rows+" result_count="+ids.size()+" ids="+ids);
      }
    }
  }
}

