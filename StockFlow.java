import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.file.*;
import java.sql.*;
import java.io.*;
import static java.nio.charset.StandardCharsets.UTF_8;

public class StockFlow {
    static Connection db;

    public static void main(String[] args) throws Exception {
        db = DriverManager.getConnection(System.getenv().getOrDefault("STOCK_DB","jdbc:h2:./stock"));
        try (Statement st = db.createStatement()) {
            st.execute("CREATE TABLE IF NOT EXISTS items(sku VARCHAR(24) PRIMARY KEY,qty BIGINT CHECK(qty>=0))");
            st.execute("CREATE TABLE IF NOT EXISTS moves(id BIGINT GENERATED ALWAYS AS IDENTITY,sku VARCHAR(24) REFERENCES items,delta INT,created TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
        }
        db.setAutoCommit(false);
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1",4313),0);
        server.createContext("/", StockFlow::handle);
        server.start();
    }

    static void move(String input) throws SQLException {
        if (!input.matches("[A-Z0-9_-]{1,24}\\|-?[1-9][0-9]{0,5}")) throw new IllegalArgumentException();
        String[] parts = input.split("\\|");
        int delta = Integer.parseInt(parts[1]);
        if (Math.abs(delta)>100000) throw new IllegalArgumentException();
        try (var init = db.prepareStatement("INSERT INTO items SELECT ?,0 WHERE NOT EXISTS(SELECT 1 FROM items WHERE sku=?)");
             var change = db.prepareStatement("UPDATE items SET qty=qty+? WHERE sku=? AND qty+?>=0");
             var log = db.prepareStatement("INSERT INTO moves(sku,delta) VALUES(?,?)")) {
            init.setString(1,parts[0]);
            init.setString(2,parts[0]);
            init.executeUpdate();
            change.setInt(1,delta);
            change.setString(2,parts[0]);
            change.setInt(3,delta);
            if (change.executeUpdate()!=1) throw new IllegalArgumentException();
            log.setString(1,parts[0]);
            log.setInt(2,delta);
            log.executeUpdate();
        }
    }

    static synchronized String inventory(HttpExchange ex) throws Exception {
        try (Statement st = db.createStatement()) {
            if ("POST".equals(ex.getRequestMethod())) {
                if (!"application/x-stock".equals(ex.getRequestHeaders().getFirst("Content-Type"))) throw new IllegalArgumentException();
                move(new String(ex.getRequestBody().readNBytes(64),UTF_8));
            } else if (!"GET".equals(ex.getRequestMethod())) throw new IllegalArgumentException();
            StringBuilder out = new StringBuilder();
            try(var r = st.executeQuery("SELECT sku,qty FROM items ORDER BY qty,sku")){
                while(r.next()) out.append("stock|"+r.getString(1)+"|"+r.getLong(2)+"\n");
            }
            try(var r = st.executeQuery("SELECT sku,delta,created FROM moves ORDER BY id DESC LIMIT 20")){
                while(r.next()) out.append("history|"+r.getString(1)+"|"+r.getInt(2)+"|"+r.getString(3)+"\n");
            }
            db.commit();
            return out.toString();
        } catch(Exception e) {
            db.rollback();
            throw e;
        }
    }

    static void handle(HttpExchange ex) throws IOException {
        String path=ex.getRequestURI().getPath(), type="text/plain", body;
        int status=200;
        try {
            if (path.equals("/stock")) body=inventory(ex);
            else {
                type=switch(path) {
                    case "/" -> "text/html";
                    case "/style.css" -> "text/css";
                    case "/app.js" -> "text/javascript";
                    default -> null;
                };
                if(type==null){type="text/plain";body="Missing";status=404;}
                else body=Files.readString(Path.of("public"+(path.equals("/")?"/index.html":path)));
            }
        } catch(IllegalArgumentException e) {
            status=400;body="Check SKU, quantity and available stock.";
        } catch(Exception e) {
            status=500;body="Inventory unavailable.";
        }
        byte[] bytes=body.getBytes(UTF_8);
        ex.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");
        ex.sendResponseHeaders(status,bytes.length);
        try(var out=ex.getResponseBody()){out.write(bytes);}
    }
}
