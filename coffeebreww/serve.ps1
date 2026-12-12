param(
  [int]$Port = 8182
)

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Root = $PSScriptRoot
$EnvPath = Join-Path $Root ".env"
$SchemaPath = Join-Path $Root "db\schema.sql"

function Get-DatabaseUrl {
  if (Test-Path $EnvPath) {
    $lines = Get-Content $EnvPath -ErrorAction SilentlyContinue
    foreach ($line in $lines) {
      $trim = $line.Trim()
      if ($trim -and -not $trim.StartsWith("#") -and $trim -match "^DATABASE_URL\s*=\s*(.+)$") {
        $val = $Matches[1].Trim().Trim('"').Trim("'")
        if ($val) { return $val }
      }
    }
  }
  if ($env:DATABASE_URL) { return $env:DATABASE_URL.Trim() }
  return $null
}

function Get-NeonSqlEndpoint([string]$ConnStr) {
  if (-not $ConnStr) { throw "DATABASE_URL belum diatur." }
  $normalized = $ConnStr -replace '^postgres(ql)?://', 'https://'
  $uri = [System.Uri]$normalized
  return "https://$($uri.Host)/sql"
}

function Invoke-NeonSql([string]$ConnStr, [string]$Query, [object[]]$Params = @()) {
  $endpoint = Get-NeonSqlEndpoint $ConnStr
  $payloadObj = @{
    query  = $Query
    params = @($Params)
  }
  $jsonBody = $payloadObj | ConvertTo-Json -Depth 8 -Compress
  $headers = @{
    "Neon-Connection-String" = $ConnStr
    "Accept"                 = "application/json"
  }
  $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($jsonBody)
  $response = Invoke-RestMethod -Uri $endpoint -Method Post -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bodyBytes -TimeoutSec 20
  return $response
}

function Initialize-NeonSchema([string]$ConnStr) {
  $ddlStatements = @(
    @"
CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  large_addon INTEGER NOT NULL DEFAULT 6000,
  badge TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
"@,
    @"
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_nim TEXT NOT NULL,
  order_mode TEXT NOT NULL CHECK (order_mode IN ('Delivery', 'Dine in', 'Take away')),
  delivery_address TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  promo_code TEXT DEFAULT '',
  subtotal INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Preparing',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
"@,
    @"
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('Small', 'Large')),
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price > 0)
)
"@,
    @"
CREATE TABLE IF NOT EXISTS donations (
  id SERIAL PRIMARY KEY,
  donor_name TEXT NOT NULL,
  donor_nim TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
"@,
    "CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)",
    "CREATE INDEX IF NOT EXISTS idx_orders_customer_nim ON orders (customer_nim)",
    "CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id)",
    @"
INSERT INTO menu_items (id, name, category, price, large_addon, badge, image, description)
VALUES
  ('cb-cappuccino', 'Cappuccino', 'Coffee', 25000, 6000, 'Best Seller', 'assets/images/cappuccino.jpg', 'Espresso arabika Gayo berpadu susu segar kukus dan microfoam lembut bertabur bubuk kakao.'),
  ('cb-latte', 'Coffee Latte', 'Coffee', 27000, 6000, 'Signature', 'assets/images/latte.jpg', 'Racikan double espresso house blend dengan susu creamy dingin yang seimbang dan halus.'),
  ('cb-americano', 'Americano', 'Coffee', 22000, 5000, 'Classic', 'assets/images/americano.jpg', 'Ekstraksi espresso segar dengan air mineral dingin dan es kristal untuk rasa kopi yang bersih.'),
  ('cb-v60', 'V60 Pour Over', 'Coffee', 32000, 8000, 'Single Origin', 'assets/images/v60.jpg', 'Seduhan manual V60 biji Flores & Toraja dengan aroma floral, citrus cerah, dan aftertaste manis.'),
  ('cb-caramel-latte', 'Caramel Macchiato', 'Coffee', 30000, 6000, 'Sweet Brew', 'assets/images/latte.jpg', 'Lapisan susu vanila lembut, espresso panggang medium, dan saus karamel bakar rumahan.'),
  ('cb-espresso-tonic', 'Cold Brew Tonic', 'Coffee', 29000, 6000, 'Refreshing', 'assets/images/v60.jpg', 'Cold brew 16 jam dipadu sparkling tonic water menyegarkan dengan sentuhan kulit jeruk.'),
  ('cb-matcha', 'Matcha Latte', 'Non Coffee', 28000, 6000, 'Uji Matcha', 'assets/images/matcha.jpg', 'Bubuk matcha Jepang grade seremonial dikocok halus bersama susu segar dingin dan es.'),
  ('cb-hojicha', 'Roasted Hojicha', 'Non Coffee', 29000, 6000, 'Toasty', 'assets/images/cappuccino.jpg', 'Teh hijau panggang beraroma kacang hangat dengan susu oat lembut yang rendah kafein.'),
  ('cb-choco', 'Belgian Chocolate', 'Non Coffee', 26000, 6000, 'Creamy', 'assets/images/latte.jpg', 'Cokelat hitam Belgia 70% kaya rasa dipadukan susu dingin creamy tanpa rasa pahit berlebih.'),
  ('cb-katsu-sando', 'Smoked Beef Croissant', 'Food', 38000, 8000, 'Savory', 'assets/images/croissant.jpg', 'Croissant mentega renyah berisi smoked beef panggang, keju cheddar leleh, dan saus mustard madu.'),
  ('cb-truffle-toast', 'Truffle Egg Brioche', 'Food', 36000, 7000, 'Brunch', 'assets/images/croissant.jpg', 'Roti brioche panggang mentega dengan scrambled egg lembut dan sentuhan minyak truffle aromatik.'),
  ('cb-croissant', 'Butter Croissant Duo', 'Snack', 26000, 8000, 'Fresh Baked', 'assets/images/croissant.jpg', 'Croissant mentega Prancis berlapis renyah dan pain au chocolat hangat baru keluar dari oven.'),
  ('cb-almond-danish', 'Almond Chocolate Puff', 'Snack', 28000, 7000, 'Crispy', 'assets/images/croissant.jpg', 'Pastry berlapis renyah dengan isian cokelat gelap dan taburan kacang almond panggang.'),
  ('cb-affogato', 'Espresso Affogato', 'Dessert', 30000, 6000, 'Sweet Treat', 'assets/images/v60.jpg', 'Es krim vanila bean premium disiram espresso panas segar untuk perpaduan dingin dan hangat.'),
  ('cb-tiramisu', 'CoffeeBreww Tiramisu', 'Dessert', 34000, 8000, 'Chef Choice', 'assets/images/cappuccino.jpg', 'Biskuit savoiardi celup espresso dengan krim mascarpone lembut dan taburan cokelat bubuk.')
ON CONFLICT (id) DO NOTHING
"@
  )
  foreach ($sql in $ddlStatements) {
    Invoke-NeonSql -ConnStr $ConnStr -Query $sql | Out-Null
  }
}

function Send-JsonResponse($Context, [int]$StatusCode, $Data) {
  $json = $Data | ConvertTo-Json -Depth 10
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $Context.Response.StatusCode = $StatusCode
  $Context.Response.ContentType = "application/json; charset=utf-8"
  $Context.Response.ContentLength64 = $bytes.Length
  $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Read-JsonBody($Context) {
  $reader = New-Object System.IO.StreamReader($Context.Request.InputStream, [System.Text.Encoding]::UTF8)
  $raw = $reader.ReadToEnd()
  if ([string]::IsNullOrWhiteSpace($raw)) { return @{} }
  return $raw | ConvertFrom-Json
}

$Listener = New-Object System.Net.HttpListener
$Prefix = "http://localhost:$Port/"
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "CoffeeBreww + Neon API Server berjalan di $Prefix" -ForegroundColor Green

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".sql"  = "text/plain; charset=utf-8"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Path = $Context.Request.Url.AbsolutePath
    $Method = $Context.Request.HttpMethod

    try {
      if ($Path.StartsWith("/api/")) {
        $ConnStr = Get-DatabaseUrl

        if ($Path -eq "/api/health" -and $Method -eq "GET") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 200 @{ connected = $false; configured = $false; message = "DATABASE_URL belum diatur" }
          } else {
            $res = Invoke-NeonSql -ConnStr $ConnStr -Query "SELECT current_database() AS db_name, NOW() AS server_time"
            $row = if ($res.rows -and $res.rows.Count -gt 0) { $res.rows[0] } else { @{} }
            Send-JsonResponse $Context 200 @{ connected = $true; configured = $true; database = $row.db_name; serverTime = $row.server_time }
          }
        }
        elseif ($Path -eq "/api/config" -and $Method -eq "POST") {
          $body = Read-JsonBody $Context
          $newUrl = [string]$body.databaseUrl
          if (-not ($newUrl -match '^postgres(ql)?://.+@.+/')) {
            Send-JsonResponse $Context 400 @{ ok = $false; error = "Format Connection String Neon tidak valid." }
          } else {
            Set-Content -Path $EnvPath -Value "DATABASE_URL=$newUrl" -Encoding UTF8
            Initialize-NeonSchema $newUrl
            Send-JsonResponse $Context 200 @{ ok = $true; connected = $true; message = "Terhubung ke Neon PostgreSQL dan tabel berhasil dibuat!" }
          }
        }
        elseif ($Path -eq "/api/init-db" -and $Method -eq "POST") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 400 @{ ok = $false; error = "DATABASE_URL belum dikonfigurasi." }
          } else {
            Initialize-NeonSchema $ConnStr
            Send-JsonResponse $Context 200 @{ ok = $true; message = "Schema & seed CoffeeBreww siap di Neon." }
          }
        }
        elseif ($Path -eq "/api/menu" -and $Method -eq "GET") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 503 @{ ok = $false; error = "DATABASE_URL belum dikonfigurasi." }
          } else {
            $res = Invoke-NeonSql -ConnStr $ConnStr -Query "SELECT id, name, category, price, large_addon, badge, image, description FROM menu_items ORDER BY created_at ASC"
            Send-JsonResponse $Context 200 @{ ok = $true; items = @($res.rows) }
          }
        }
        elseif ($Path -eq "/api/orders" -and $Method -eq "GET") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 200 @{ ok = $false; configured = $false; orders = @() }
          } else {
            $q = @"
SELECT
  o.id,
  o.order_code,
  o.customer_name,
  o.customer_nim,
  o.order_mode,
  o.delivery_address,
  o.notes,
  o.promo_code,
  o.subtotal,
  o.delivery_fee,
  o.discount,
  o.grand_total,
  o.status,
  TO_CHAR(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS created_label,
  COALESCE(
    json_agg(
      json_build_object(
        'menu_item_id', oi.menu_item_id,
        'name', oi.item_name,
        'size', oi.size,
        'qty', oi.qty,
        'unitPrice', oi.unit_price
      ) ORDER BY oi.id ASC
    ) FILTER (WHERE oi.id IS NOT NULL),
    '[]'::json
  ) AS items
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id
ORDER BY o.created_at DESC
LIMIT 50
"@
            $res = Invoke-NeonSql -ConnStr $ConnStr -Query $q
            Send-JsonResponse $Context 200 @{ ok = $true; configured = $true; orders = @($res.rows) }
          }
        }
        elseif ($Path -eq "/api/orders" -and $Method -eq "POST") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 503 @{ ok = $false; error = "DATABASE_URL belum dikonfigurasi." }
          } else {
            $body = Read-JsonBody $Context
            $itemsJson = ($body.items | ConvertTo-Json -Depth 5 -Compress)
            if (-not $body.items -or $body.items.Count -eq 0) {
              Send-JsonResponse $Context 400 @{ ok = $false; error = "Keranjang pesanan kosong." }
            } else {
              $cte = @"
WITH inserted_order AS (
  INSERT INTO orders (
    order_code, customer_name, customer_nim, order_mode,
    delivery_address, notes, promo_code,
    subtotal, delivery_fee, discount, grand_total, status
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  RETURNING id, order_code, TO_CHAR(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS created_label
),
inserted_items AS (
  INSERT INTO order_items (order_id, menu_item_id, item_name, size, qty, unit_price)
  SELECT
    io.id,
    x.id,
    x.name,
    x.size,
    x.qty,
    x."unitPrice"
  FROM inserted_order io
  CROSS JOIN jsonb_to_recordset($13::jsonb) AS x(id text, name text, size text, qty int, "unitPrice" int)
  RETURNING id
)
SELECT io.id, io.order_code, io.created_label, (SELECT COUNT(*) FROM inserted_items) AS item_count
FROM inserted_order io
"@
              $params = @(
                [string]$body.orderId,
                [string]$body.customerName,
                [string]$body.customerNim,
                [string]$body.mode,
                [string]$body.address,
                [string]$body.notes,
                [string]$body.promoCode,
                [int]$body.subtotal,
                [int]$body.deliveryFee,
                [int]$body.discount,
                [int]$body.grandTotal,
                [string](if ($body.status) { $body.status } else { "Preparing" }),
                [string]$itemsJson
              )
              $res = Invoke-NeonSql -ConnStr $ConnStr -Query $cte -Params $params
              Send-JsonResponse $Context 201 @{ ok = $true; order = $res.rows[0] }
            }
          }
        }
        elseif ($Path -eq "/api/donations" -and $Method -eq "POST") {
          if (-not $ConnStr) {
            Send-JsonResponse $Context 503 @{ ok = $false; error = "DATABASE_URL belum dikonfigurasi." }
          } else {
            $body = Read-JsonBody $Context
            $q = "INSERT INTO donations (donor_name, donor_nim, amount) VALUES ($1, $2, $3) RETURNING id, created_at"
            $res = Invoke-NeonSql -ConnStr $ConnStr -Query $q -Params @([string]$body.name, [string]$body.nim, [int]$body.amount)
            Send-JsonResponse $Context 201 @{ ok = $true; donation = $res.rows[0] }
          }
        }
        else {
          Send-JsonResponse $Context 404 @{ ok = $false; error = "Endpoint API tidak ditemukan." }
        }
      }
      else {
        # Static file serving
        $RelPath = $Path.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }
        $FilePath = Join-Path $Root ($RelPath -replace '/', '\')

        if ((Test-Path $FilePath) -and -not (Get-Item $FilePath).PSIsContainer) {
          $Ext = [System.IO.Path]::GetExtension($FilePath).ToLower()
          $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
          $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
          $Context.Response.ContentType = $ContentType
          $Context.Response.ContentLength64 = $Bytes.Length
          $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        } else {
          $Context.Response.StatusCode = 404
          $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
          $Context.Response.OutputStream.Write($NotFound, 0, $NotFound.Length)
        }
      }
    }
    catch {
      $errMsg = $_.Exception.Message
      try {
        Send-JsonResponse $Context 500 @{ ok = $false; error = $errMsg }
      } catch {}
    }
    finally {
      try { $Context.Response.OutputStream.Close() } catch {}
    }
  }
} finally {
  $Listener.Stop()
}
