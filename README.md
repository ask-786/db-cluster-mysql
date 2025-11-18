## Create the cluster (cleanest for your mock)

Since this is a **local mock**, this is honestly the least painful and most deterministic way forward.

### 1. Wipe everything one last time

From your project root:

```bash
docker-compose down -v
rm -rf router/conf/* router/data/*
```

This gives you a completely fresh MySQL + Router + app environment.

### 2. Bring containers back up (without router yet, if you want)

```bash
docker-compose up -d mysql1 mysql2 mysql3
```

Make sure all 3 MySQLs are `Up`.

### 3. Create the InnoDB cluster again

Connect to `mysql1` with MySQL Shell:

```bash
docker exec -it mysql1 mysqlsh root@mysql1:3306 -prootpass
\js
```

Configure each instance (this will also create `cluster_admin` for you):

```js
dba.configureInstance('root@mysql1:3306', {
  password: 'rootpass',
  clusterAdmin: 'cluster_admin',
  clusterAdminPassword: 'cluster_pass'
});

dba.configureInstance('root@mysql2:3306', {
  password: 'rootpass',
  clusterAdmin: 'cluster_admin',
  clusterAdminPassword: 'cluster_pass'
});

dba.configureInstance('root@mysql3:3306', {
  password: 'rootpass',
  clusterAdmin: 'cluster_admin',
  clusterAdminPassword: 'cluster_pass'
});
```

Create the cluster and add instances:

```js
var cluster = dba.createCluster('myCluster');  // on mysql1

cluster.addInstance('cluster_admin@mysql2:3306', {
  password: 'cluster_pass',
  recoveryMethod: 'clone'
});

cluster.addInstance('cluster_admin@mysql3:3306', {
  password: 'cluster_pass',
  recoveryMethod: 'clone'
});

cluster.status();
```

You want to see 3 members ONLINE and `status: "OK"`.

### 4. Bootstrap Router into `router/conf`

Now start `db-router` in “dummy” mode to bootstrap:

```bash
docker-compose up -d db-router
docker exec -it db-router bash
```

Inside:

```bash
mkdir -p /etc/mysqlrouter /var/lib/mysqlrouter
chown -R mysqlrouter:mysqlrouter /etc/mysqlrouter /var/lib/mysqlrouter

mysqlrouter \
  --bootstrap cluster_admin@mysql1:3306 \
  --directory /etc/mysqlrouter \
  --user=mysqlrouter \
  --force
# password: cluster_pass

ls -R /etc/mysqlrouter   # verify mysqlrouter.conf exists
exit
```

Now your `router/conf` folder on the host will contain a **real** `mysqlrouter.conf`.

### 5. Run Router with the generated config

Adjust `db-router` in `docker-compose.yml` to the final form:

```yaml
db-router:
  image: mysql/mysql-router:8.0
  container_name: db-router
  command: ["mysqlrouter", "-c", "/etc/mysqlrouter/mysqlrouter.conf", "-f"]
  volumes:
    - ./router/conf:/etc/mysqlrouter
    - ./router/data:/var/lib/mysqlrouter
  depends_on:
    - mysql1
  ports:
    - "6446:6446"
    - "6447:6447"
  networks:
    - app-net
```

Then:

```bash
docker-compose up -d db-router
docker logs db-router
```

You should see Router starting cleanly. From the host:

```bash
telnet localhost 6446   # should show MySQL handshake noise
```

### 6. Create DB / table / app user on PRIMARY

```bash
docker exec -it mysql1 mysql -uroot -prootpass -e "
  CREATE DATABASE demo;
  USE demo;
  CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL
  );
  CREATE USER 'app_user'@'%' IDENTIFIED BY 'app_pass';
  GRANT ALL PRIVILEGES ON demo.* TO 'app_user'@'%';
  FLUSH PRIVILEGES;
"
```

Verify table exists on mysql2/mysql3 as well (replication OK).

### 7. Point Node to Router and test

In `docker-compose.yml`:

```yaml
server:
  build: ./server
  container_name: node-server
  environment:
    DB_HOST: db-router
    DB_PORT: 6446
    DB_USER: app_user
    DB_PASSWORD: app_pass
    DB_DATABASE: demo
  depends_on:
    - db-router
  ports:
    - "3000:3000"
  networks:
    - app-net
```

Then:

```bash
docker-compose up -d server
curl http://localhost:3000/users
```

That should finally give you real data (or `[]` if empty) through the router.

At that point, your whole stack is “fresh” and consistent; failover + data sync will work as designed.
